import { randomUUID } from "node:crypto"

import { createStore } from "@inglorious/store"
import { stampSender } from "@inglorious/store/client/sender.js"
import { serialize } from "@inglorious/utils/data-structures/object.js"
import { WebSocket } from "ws"

const MAX_BUFFERED_BYTES = 1_048_576 // 1 MiB
const NOT_EMPTY = 0

/** Close code for a socket a newer one with the same token took over from. */
export const CLOSE_REPLACED = 4002

/**
 * One store and the players sharing it. Players are kept by a secret token,
 * which a client sends back to reconnect, and known to everyone by a public
 * `playerId`: anyone who sees a `playerJoin` learns the id, so the id alone
 * must never be enough to take a player's place.
 *
 * @param {string} code - The room's code, `""` without rooms.
 * @param {Object} config - A store config: `types`, `entities`, `systems`...
 * @param {Object} options
 * @param {number} options.maxPlayers - Players at once, reserved slots included.
 * @param {number} options.reserveMs - How long a disconnected player's slot is kept.
 * @param {() => number} options.now - The clock, in milliseconds.
 */
export function createRoom(code, config, { maxPlayers, reserveMs, now }) {
  const store = createStore({ ...config, updateMode: "manual" })
  const slots = new Map()
  let emptySince = now()

  return { code, store, join, leave, receive, tick, sync, emptyFor }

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

    // Events already relayed to the others must be in the state the newcomer gets.
    store.update()
    send(ws, {
      type: "stateInit",
      payload: store.getState(),
      playerId: slot.playerId,
      token,
      room: code,
    })

    if (previous) {
      previous.close(CLOSE_REPLACED, "replaced")
    } else {
      dispatch({ type: "playerJoin", payload: { playerId: slot.playerId } })
    }

    return true
  }

  /** Frees a socket's seat, keeping its slot for `reserveMs`. */
  function leave(ws) {
    const slot = slotOf(ws)
    if (!slot) return

    slot.ws = null
    slot.expiresAt = now() + reserveMs
    if (![...slots.values()].some(({ ws }) => ws)) emptySince = now()
    dispatch({ type: "playerLeave", payload: { playerId: slot.playerId } })
  }

  /** An accepted event from a player, stamped with who sent it and relayed to the others. */
  function receive(ws, { type, payload }) {
    const slot = slotOf(ws)
    if (!slot) return

    dispatch({ type, payload: stampSender(payload, slot.playerId) }, ws)
  }

  /** Runs one frame, as the engine does: `update` with the seconds passed, then the queue. */
  function tick(dt) {
    store.notify("update", dt)
    store.update()
  }

  /** Sends everyone the whole state, to undo any drift between stores. */
  function sync() {
    store.update()
    broadcast(serialize({ type: "stateSync", payload: store.getState() }))
  }

  /** @returns {number} Milliseconds since the last player left, `0` while someone is in. */
  function emptyFor() {
    return emptySince === null ? NOT_EMPTY : now() - emptySince
  }

  function dispatch(event, sender) {
    store.dispatch(event)
    broadcast(serialize(event), sender)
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
  if (ws.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
    ws.terminate()
    return
  }
  ws.send(message)
}
