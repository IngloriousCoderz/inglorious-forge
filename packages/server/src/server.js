import { randomInt } from "node:crypto"
import http from "node:http"
import { performance } from "node:perf_hooks"

import { deserialize } from "@inglorious/utils/data-structures/object.js"
import { WebSocketServer } from "ws"

import { createRateLimiter } from "./rate-limit.js"
import { createRoom } from "./room.js"

const ONE_SECOND = 1000
const DEFAULT_FPS = 60
const MAX_DT = 0.25
const DEFAULT_MAX_PAYLOAD_BYTES = 16_384 // 16 KiB
const DEFAULT_RATE = { perSecond: 30, burst: 60, graceSeconds: 5 }
const DEFAULT_RESERVE_SECONDS = 60
const DEFAULT_HEARTBEAT_SECONDS = 25
const DEFAULT_IDLE_SECONDS = 600
const DEFAULT_CODE_LENGTH = 4
const ROOM_CHECK_SECONDS = 10
const MAX_TOKEN_LENGTH = 64
const MAX_CODE_LENGTH = 32
// No I or O, which read as 1 and 0 when a code is said aloud or written on a board.
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"
const NO_ROOM = ""
const NEVER = 0
const ANY_PORT = 0
const FROM_START = 0

// Application close codes live in 4000-4999: https://www.rfc-editor.org/rfc/rfc6455#section-7.4.2
const CLOSE_FULL = 4001
const CLOSE_ROOM_MISSING = 4004
const CLOSE_FLOOD = 4008

// Events only the server may send: a client sending one would speak for the server.
const SERVER_EVENTS = ["playerJoin", "playerLeave", "stateInit", "stateSync"]
// Events every store makes for itself, which would run twice if relayed.
const LOCAL_EVENTS = ["update", "create", "destroy"]

/**
 * A multiplayer server: one authoritative store per room, ticking like the
 * engine, receiving the events clients send, stamping each with its sender and
 * relaying it to the others. Importing it does nothing; call `listen`, or attach
 * it to a server of your own with `server`.
 *
 * @param {import("../types/index.d.ts").ServerOptions} options
 * @returns {import("../types/index.d.ts").MultiplayerServer}
 */
export function createServer({
  game,
  server,
  path,
  acceptedEvents,
  maxPlayers = Infinity,
  maxPayloadBytes = DEFAULT_MAX_PAYLOAD_BYTES,
  rate = DEFAULT_RATE,
  reserveSeconds = DEFAULT_RESERVE_SECONDS,
  heartbeatSeconds = DEFAULT_HEARTBEAT_SECONDS,
  rooms = false,
  snapshotSeconds = NEVER,
  fps = DEFAULT_FPS,
  logger = console,
  now = Date.now,
} = {}) {
  if (!game) throw new TypeError("createServer needs a `game`")

  const httpServer = server ?? http.createServer()
  const wss = new WebSocketServer({
    server: httpServer,
    path,
    maxPayload: maxPayloadBytes,
  })
  const isAccepted = acceptance(acceptedEvents)
  const { perSecond, burst, graceSeconds } = { ...DEFAULT_RATE, ...rate }
  const idleMs = (rooms?.idleSeconds ?? DEFAULT_IDLE_SECONDS) * ONE_SECOND
  const codeLength = rooms?.codeLength ?? DEFAULT_CODE_LENGTH
  const roomOptions = {
    maxPlayers,
    reserveMs: reserveSeconds * ONE_SECOND,
    now,
  }

  const roomsByCode = new Map()
  const alive = new WeakMap()
  const timers = []

  if (!rooms) openRoom(NO_ROOM)

  wss.on("connection", connect)

  if (fps > NEVER) {
    let lastTime = performance.now()
    every(ONE_SECOND / fps, () => {
      const time = performance.now()
      const dt = Math.min((time - lastTime) / ONE_SECOND, MAX_DT)
      lastTime = time
      for (const room of roomsByCode.values()) room.tick(dt)
    })
  }
  if (snapshotSeconds > NEVER) {
    every(snapshotSeconds * ONE_SECOND, () => {
      for (const room of roomsByCode.values()) room.sync()
    })
  }
  if (rooms) {
    every(Math.min(idleMs, ROOM_CHECK_SECONDS * ONE_SECOND), dropIdleRooms)
  }
  every(heartbeatSeconds * ONE_SECOND, beat)

  return {
    httpServer,
    rooms: roomsByCode,

    listen(port = ANY_PORT) {
      return new Promise((resolve, reject) => {
        httpServer.once("error", reject)
        httpServer.listen(port, () => {
          httpServer.off("error", reject)
          resolve(httpServer.address().port)
        })
      })
    },

    close() {
      timers.forEach(clearInterval)
      for (const ws of wss.clients) ws.terminate()
      roomsByCode.clear()
      return new Promise((resolve) => {
        wss.close(() => {
          if (server || !httpServer.listening) return resolve()
          httpServer.close(() => resolve())
        })
      })
    },
  }

  function connect(ws, req) {
    const query = new URL(req.url, "http://localhost").searchParams
    const room = roomFor(query.get("room"))
    if (!room) {
      ws.close(CLOSE_ROOM_MISSING, "room missing")
      return
    }

    const token = query.get("token")?.slice(FROM_START, MAX_TOKEN_LENGTH)
    if (!room.join(ws, token)) {
      ws.close(CLOSE_FULL, "room full")
      return
    }

    const limiter = createRateLimiter({
      perSecond,
      burst,
      graceMs: graceSeconds * ONE_SECOND,
      now,
    })
    alive.set(ws, true)

    ws.on("pong", () => alive.set(ws, true))
    ws.on("error", (error) => {
      logger.warn("WebSocket error", error)
      ws.terminate()
    })
    ws.on("close", () => room.leave(ws))
    ws.on("message", (raw, isBinary) => {
      if (!limiter.allow()) {
        if (limiter.shouldClose()) ws.close(CLOSE_FLOOD, "too many messages")
        return
      }
      if (isBinary) return

      const event = parse(raw.toString())
      if (event && isAccepted(event)) room.receive(ws, event)
    })
  }

  /** The room a client asked for; a new one when rooms are on and it asked for none. */
  function roomFor(code) {
    if (!rooms) return roomsByCode.get(NO_ROOM)
    if (!code) return openRoom(newCode())
    return roomsByCode.get(
      code.slice(FROM_START, MAX_CODE_LENGTH).toUpperCase(),
    )
  }

  function openRoom(code) {
    const config = typeof game === "function" ? game(code) : copyGame(game)
    const room = createRoom(code, config, roomOptions)
    roomsByCode.set(code, room)
    if (code) logger.info(`Room ${code} opened`)
    return room
  }

  function newCode() {
    let code
    do {
      code = Array.from(
        { length: codeLength },
        () => CODE_LETTERS[randomInt(CODE_LETTERS.length)],
      ).join("")
    } while (roomsByCode.has(code))
    return code
  }

  function dropIdleRooms() {
    for (const [code, room] of roomsByCode) {
      if (room.emptyFor() >= idleMs) {
        roomsByCode.delete(code)
        logger.info(`Room ${code} closed`)
      }
    }
  }

  /**
   * Pings every socket and cuts those that did not answer the last ping: a
   * client that vanished without closing (a phone going to sleep, a dropped
   * Wi-Fi) would otherwise hold its seat forever.
   * https://github.com/websockets/ws#how-to-detect-and-close-broken-connections
   */
  function beat() {
    for (const ws of wss.clients) {
      if (!alive.get(ws)) {
        ws.terminate()
        continue
      }
      alive.set(ws, false)
      ws.ping()
    }
  }

  function every(ms, callback) {
    const timer = setInterval(callback, ms)
    timer.unref()
    timers.push(timer)
  }
}

/**
 * Which client events go into the store. Without a list, every event but the
 * server's own and those each store makes for itself.
 */
function acceptance(acceptedEvents) {
  if (typeof acceptedEvents === "function") {
    return (event) => isClientEvent(event) && acceptedEvents(event)
  }
  if (Array.isArray(acceptedEvents)) {
    const accepted = new Set(acceptedEvents)
    return (event) => isClientEvent(event) && accepted.has(event.type)
  }
  return isClientEvent
}

function isClientEvent({ type }) {
  return !SERVER_EVENTS.includes(type) && !LOCAL_EVENTS.includes(type)
}

function parse(text) {
  try {
    const event = deserialize(text)
    return typeof event?.type === "string" ? event : null
  } catch {
    return null
  }
}

/** A room's own entities, so rooms made from one config never share them. */
function copyGame(game) {
  return { ...game, entities: structuredClone(game.entities ?? {}) }
}
