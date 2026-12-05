import { randomUUID } from "node:crypto"

import { createStore } from "@inglorious/store"
import { stampSender } from "@inglorious/store/client/sender.js"
import { serialize } from "@inglorious/utils/data-structures/object.js"
import { WebSocket } from "ws"

const MAX_BUFFERED_BYTES = 1_048_576 // 1 MiB
const NOT_EMPTY = 0

/** Close code for a socket a newer one with the same token took over from. */
export const CLOSE_REPLACED = 4002
/** Close code for a host a newer host took over from. */
export const CLOSE_HOST_REPLACED = 4003

/**
 * One store and the players sharing it. Players are kept by a secret token,
 * which a client sends back to reconnect, and known to everyone by a public
 * `playerId`: anyone who sees a `playerJoin` learns the id, so the id alone
 * must never be enough to take a player's place.
 *
 * Without a config the room is a relay: a host (a projector tab) keeps the
 * authoritative store, and the room forwards the players' events to it and its
 * messages to the players, keeping only who is seated.
 *
 * @param {string} code - The room's code, `""` without rooms.
 * @param {Object | null} config - A store config: `types`, `entities`, `systems`...; `null` for a relay.
 * @param {Object} options
 * @param {number} options.maxPlayers - Players at once, reserved slots included.
 * @param {number} options.reserveMs - How long a disconnected player's slot is kept.
 * @param {() => number} options.now - The clock, in milliseconds.
 */
export function createRoom(code, config, { maxPlayers, reserveMs, now }) {
  const store = config && createStore({ ...config, updateMode: "manual" })
  const slots = new Map()
  let host = null
  let emptySince = now()

  return {
    code,
    store,
    get hasHost() {
      return Boolean(host)
    },
    join,
    seatHost,
    leave,
    receive,
    receiveFromHost,
    tick,
    sync,
    emptyFor,
  }

  /**
   * Seats a socket, in its old slot when the token is known, and sends it the state.
   * @returns {boolean} `false` when the room is full.
   */
  function join(ws, token) {
    const time = now()
    for (const [key, slot] of slots) {
      if (!slot.ws && slot.expiresAt <= time) slots.delete(key)
    }

    let slot = slots.get(token)
    if (!slot) {
      if (slots.size >= maxPlayers) return false
      token = randomUUID()
      slot = { playerId: randomUUID(), ws: null, expiresAt: Infinity }
      slots.set(token, slot)
    }

    const previous = slot.ws
    slot.ws = ws
    emptySince = null

    const init = {
      type: "stateInit",
      playerId: slot.playerId,
      token,
      room: code,
    }
    if (store) {
      // Events already relayed to the others must be in the state the newcomer gets.
      store.update()
      init.payload = store.getState()
    }
    send(ws, init)

    if (previous) {
      previous.close(CLOSE_REPLACED, "replaced")
    } else {
      dispatch({ type: "playerJoin", payload: { playerId: slot.playerId } })
    }

    // A relay has no state to give: the host sends it, after the join above.
    if (!store) {
      if (host) send(host, { type: "stateRequest", to: slot.playerId })
      else send(ws, { type: "hostMissing" })
    }

    return true
  }

  /**
   * Seats the host of a relay room, replacing any older one, and tells it who
   * is already seated so its store can catch up; then asks it for the state.
   */
  function seatHost(ws) {
    const previous = host
    host = ws
    emptySince = null

    send(ws, { type: "stateInit", room: code })
    previous?.close(CLOSE_HOST_REPLACED, "replaced")

    const seated = [...slots.values()].filter(({ ws }) => ws)
    for (const { playerId } of seated) {
      send(ws, { type: "playerJoin", payload: { playerId } })
    }
    if (!seated.length) return

    send(ws, { type: "stateRequest" })
    // A host replacing one still connected was never missed.
    if (!previous) broadcast(serialize({ type: "hostBack" }))
  }

  /** Frees a socket's seat, keeping a player's slot for `reserveMs`. */
  function leave(ws) {
    if (ws === host) {
      host = null
      markIfEmpty()
      broadcast(serialize({ type: "hostMissing" }))
      return
    }

    const slot = slotOf(ws)
    if (!slot) return

    slot.ws = null
    slot.expiresAt = now() + reserveMs
    markIfEmpty()
    dispatch({ type: "playerLeave", payload: { playerId: slot.playerId } })
  }

  /** An accepted event from a player, stamped with who sent it and relayed to the others. */
  function receive(ws, { type, payload }) {
    const slot = slotOf(ws)
    if (!slot) return

    dispatch({ type, payload: stampSender(payload, slot.playerId) }, ws)
  }

  /**
   * A message from the host, sent on to the player `to`, or to every player but
   * `except`. The host holds the key, so whatever it sends goes through.
   */
  function receiveFromHost(ws, { to, except, ...event }) {
    if (ws !== host) return

    const message = serialize(event)
    if (to === undefined) {
      broadcast(message, socketOf(except))
      return
    }
    const target = socketOf(to)
    if (target) sendRaw(target, message)
  }

  /** Runs one frame, as the engine does: `update` with the seconds passed, then the queue. */
  function tick(dt) {
    if (!store) return
    store.notify("update", dt)
    store.update()
  }

  /** Sends everyone the whole state, to undo any drift between stores; a relay asks its host to. */
  function sync() {
    if (!store) {
      if (host) send(host, { type: "stateRequest" })
      return
    }
    store.update()
    broadcast(serialize({ type: "stateSync", payload: store.getState() }))
  }

  /** @returns {number} Milliseconds since the last player left, `0` while someone is in. */
  function emptyFor() {
    return emptySince === null ? NOT_EMPTY : now() - emptySince
  }

  /**
   * Into the store and out to the other players; in a relay, to the host
   * alone, with who sent it, and the host decides what the players hear.
   */
  function dispatch(event, sender) {
    if (store) {
      store.dispatch(event)
      broadcast(serialize(event), sender)
      return
    }
    const from = sender && slotOf(sender)?.playerId
    send(host, from ? { ...event, from } : event)
  }

  function markIfEmpty() {
    if (!host && ![...slots.values()].some(({ ws }) => ws)) emptySince = now()
  }

  function socketOf(playerId) {
    if (playerId === undefined) return null
    for (const slot of slots.values()) {
      if (slot.playerId === playerId) return slot.ws
    }
    return null
  }

  function broadcast(message, except) {
    for (const { ws } of slots.values()) {
      if (ws && ws !== except) sendRaw(ws, message)
    }
  }

  function slotOf(ws) {
    for (const slot of slots.values()) {
      if (slot.ws === ws) return slot
    }
    return null
  }
}

/** Sends a message to one socket, if it is still there. */
export function send(ws, message) {
  sendRaw(ws, serialize(message))
}

/**
 * Cuts a client that stopped reading: its queue would otherwise grow without
 * limit in the server's memory.
 * https://github.com/websockets/ws/blob/master/doc/ws.md#websocketbufferedamount
 */
function sendRaw(ws, message) {
  if (ws?.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
    ws.terminate()
    return
  }
  ws.send(message)
}
