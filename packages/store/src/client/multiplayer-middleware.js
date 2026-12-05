import {
  deserialize,
  extend,
  serialize,
} from "@inglorious/utils/data-structures/object.js"

import { createEventFilter } from "./event-filter.js"
import { stampSender } from "./sender.js"

const DEFAULT_PORT = 3000
const DEFAULT_RECONNECTION_DELAY = 1000
const DEFAULT_MAX_RECONNECTION_DELAY = 30_000
const NO_ATTEMPTS = 0
const BACKOFF_FACTOR = 2
const STORAGE_PREFIX = "inglorious:multiplayer:"
const HOST = "host"
// Events a host relays to the players whatever its filters say, as the server does.
const PRESENCE_EVENTS = ["playerJoin", "playerLeave"]

// What the server's close codes mean for the game; any other close is retried.
const END_REASONS = {
  4001: "full",
  4002: "replaced",
  4003: "replaced",
  4004: "roomMissing",
  4005: "notHost",
}

/**
 * Creates and returns the multiplayer middleware: events that pass its filters
 * go to an `@inglorious/server`, and the events other players send come back
 * with `fromServer`.
 *
 * The server tells each client who it is in `stateInit`; the middleware then
 * dispatches `sessionStart` with `{ playerId, room }`, keeps the player's token in
 * `sessionStorage` (one player per tab, kept across a reload; `storage` to
 * keep it elsewhere, `null` not to keep it), sends it back on
 * every reconnection to get the same player, and stamps `playerId` on its own
 * events as the server stamps them for everyone else. When the server turns it
 * away for good it dispatches `sessionEnd` with `{ reason }`: `"full"`,
 * `"replaced"` (the same player opened elsewhere) or `"roomMissing"`.
 *
 * With `role: "host"` and a `hostKey`, on a server in relay mode, this store is
 * the authority (a projector tab): it connects at once, gets the players' events
 * stamped with their sender, sends every event passing its filters to all the
 * players (those from a player to all the others), and answers the server's
 * requests for the state. A wrong key ends the session with `"notHost"`.
 *
 * @param {import("../../types/client/multiplayer-middleware.d.ts").MultiplayerMiddlewareConfig} [config]
 * @returns {Function} The middleware function.
 */
export function multiplayerMiddleware(config = {}) {
  const reconnectionDelay =
    config.reconnectionDelay ?? DEFAULT_RECONNECTION_DELAY
  const maxReconnectionDelay =
    config.maxReconnectionDelay ?? DEFAULT_MAX_RECONNECTION_DELAY

  const shouldSend = createEventFilter(config)
  const isHost = config.role === HOST
  const storage =
    config.storage === undefined ? globalThis.sessionStorage : config.storage

  let serverUrl = null
  let ws = null
  let attempts = NO_ATTEMPTS
  let isEnded = false
  let session = null
  const localQueue = []

  return (store) => {
    const next = store.dispatch
    store.dispatch = (event) => send(store, event, next)
    // A host has players to hear from even before it has anything to say.
    if (isHost) establishConnection(store)
    return store
  }

  /**
   * Sends an event to the server unless it is filtered out or came from there, then
   * passes it on to the next middleware, and eventually to the store.
   */
  function send(store, event, next) {
    if (event.fromServer || !shouldSend(event)) {
      return next(event)
    }

    if (!ws && !isEnded) {
      establishConnection(store)
    }

    const stamped = session?.playerId
      ? { ...event, payload: stampSender(event.payload, session.playerId) }
      : event

    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(serialize(stamped))
    } else if (!isEnded) {
      localQueue.push(stamped)
    }

    return next(stamped)
  }

  /**
   * Opens a socket, giving the server the stored token and room to come back as
   * the same player.
   */
  function establishConnection(store) {
    serverUrl ??= config.serverUrl ?? defaultServerUrl()
    session ??= loadSession(storage, serverUrl)

    const url = new URL(serverUrl)
    const room = config.room ?? session?.room
    if (isHost) {
      url.searchParams.set("role", HOST)
      url.searchParams.set("key", config.hostKey ?? "")
    } else if (session?.token) {
      url.searchParams.set("token", session.token)
    }
    if (room) url.searchParams.set("room", room)

    const socket = new WebSocket(url)
    ws = socket

    socket.onopen = () => {
      attempts = NO_ATTEMPTS
      while (localQueue.length) {
        socket.send(serialize(localQueue.shift()))
      }
    }

    socket.onmessage = (message) => {
      const serverEvent = deserialize(message.data)

      if (serverEvent.type === "stateInit") {
        // A relay has no state of its own: it comes from the host, as `stateSync`.
        if (serverEvent.payload !== undefined) {
          store.setState(extend(store.getState(), serverEvent.payload))
        }
        if (isHost || serverEvent.token) startSession(store, serverEvent)
      } else if (serverEvent.type === "stateSync") {
        store.setState(extend(store.getState(), serverEvent.payload))
      } else if (isHost && serverEvent.type === "stateRequest") {
        // Events already relayed must be in the state the players get.
        store.update()
        socket.send(
          serialize({
            type: "stateSync",
            payload: store.getState(),
            to: serverEvent.to,
          }),
        )
      } else if (isHost) {
        const { from, ...event } = serverEvent
        const received = { ...event, fromServer: true }
        if (PRESENCE_EVENTS.includes(event.type) || shouldSend(received)) {
          socket.send(serialize({ ...event, except: from }))
        }
        store.dispatch(received)
      } else {
        store.dispatch({ ...serverEvent, fromServer: true })
      }
    }

    socket.onclose = ({ code }) => {
      if (ws !== socket) return
      ws = null

      const reason = END_REASONS[code]
      if (reason) {
        endSession(store, reason)
        return
      }

      setTimeout(() => establishConnection(store), nextDelay())
    }

    socket.onerror = () => {
      socket.close()
    }
  }

  function startSession(store, { playerId, token, room }) {
    session = isHost ? { room } : { playerId, token, room }
    saveSession(storage, serverUrl, session)
    store.dispatch({
      type: "sessionStart",
      payload: isHost ? { room } : { playerId, room },
      fromServer: true,
    })
  }

  function endSession(store, reason) {
    isEnded = true
    localQueue.length = 0
    // A stored room that is gone would turn every later visit away too.
    if (reason === "roomMissing") {
      session = null
      saveSession(storage, serverUrl, null)
    }
    store.dispatch({
      type: "sessionEnd",
      payload: { reason },
      fromServer: true,
    })
  }

  /**
   * Exponential backoff with full jitter, so a server coming back up is not
   * hit by every client at the same instant.
   * https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
   */
  function nextDelay() {
    const ceiling = Math.min(
      maxReconnectionDelay,
      reconnectionDelay * BACKOFF_FACTOR ** attempts,
    )
    attempts++
    return Math.random() * ceiling
  }
}

/**
 * Where the server is, when the caller has not said: the page's host on port
 * 3000, over `wss:` when the page is on `https:`.
 *
 * Read when it is asked for rather than when this module is imported, so that importing it
 * does not require a browser -- which is what lets the store be imported anywhere.
 *
 * @returns {string} The server's WebSocket URL.
 */
function defaultServerUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
  return `${protocol}//${window.location.hostname}:${DEFAULT_PORT}`
}

function loadSession(storage, serverUrl) {
  try {
    const stored = storage?.getItem(STORAGE_PREFIX + serverUrl)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

function saveSession(storage, serverUrl, session) {
  try {
    const key = STORAGE_PREFIX + serverUrl
    if (session) storage?.setItem(key, JSON.stringify(session))
    else storage?.removeItem(key)
  } catch {
    // Storage can be full or blocked: the player then gets a new id after a reload.
  }
}
