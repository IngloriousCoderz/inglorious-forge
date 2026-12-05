import { createStore } from "@inglorious/store"
import { multiplayerMiddleware } from "@inglorious/store/client/multiplayer-middleware.js"
import { afterEach, expect, test, vi } from "vitest"

import { createServer } from "./server.js"

const silent = { info() {}, warn() {}, error() {} }

const types = {
  Board: {
    markPlace(entity, { cell, playerId }) {
      entity.marks[cell] = playerId
    },
  },
  Session: {
    sessionStart(entity, { playerId, room }) {
      entity.playerId = playerId
      entity.room = room
    },
    sessionEnd(entity, { reason }) {
      entity.endedBy = reason
    },
    playerJoin(entity, { playerId }) {
      entity.players.push(playerId)
    },
  },
}

const game = {
  types,
  entities: { board: { type: "Board", marks: {} } },
}

let server, url

afterEach(async () => {
  await server?.close()
})

/** One browser tab's `sessionStorage`. */
function tab() {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  }
}

async function start(options) {
  server = createServer({ game, logger: silent, fps: 0, ...options })
  url = `ws://localhost:${await server.listen()}`
}

function player(config = {}, storage = tab()) {
  return createStore({
    types,
    entities: { session: { type: "Session", players: [] } },
    middlewares: [
      multiplayerMiddleware({
        serverUrl: url,
        reconnectionDelay: 10,
        whitelist: ["markPlace", "hello"],
        storage,
        ...config,
      }),
    ],
  })
}

const session = (store) => store.getState().session
const marks = (store) => store.getState().board?.marks

test("a player learns who it is, and its events reach the others stamped with it", async () => {
  await start()
  const ada = player()
  ada.notify("hello")
  await vi.waitFor(() => expect(session(ada).playerId).toBeTypeOf("string"))

  const bob = player()
  bob.notify("hello")
  await vi.waitFor(() => expect(session(bob).playerId).toBeTypeOf("string"))
  expect(marks(bob)).toEqual({})

  ada.notify("markPlace", { cell: 4 })
  const expected = { 4: session(ada).playerId }
  expect(marks(ada)).toEqual(expected)
  await vi.waitFor(() => expect(marks(bob)).toEqual(expected))
  await vi.waitFor(() => {
    server.rooms.get("").store.update()
    expect(server.rooms.get("").store.getState().board.marks).toEqual(expected)
  })
  expect(session(ada).players).toEqual([
    session(ada).playerId,
    session(bob).playerId,
  ])
})

test("after a reload in the same tab, the player comes back as itself", async () => {
  await start()
  const storage = tab()
  const first = player({}, storage)
  first.notify("hello")
  await vi.waitFor(() => expect(session(first).playerId).toBeTypeOf("string"))

  const reloaded = player({}, storage)
  reloaded.notify("hello")
  await vi.waitFor(() =>
    expect(session(reloaded).playerId).toBe(session(first).playerId),
  )
  await vi.waitFor(() => expect(session(first).endedBy).toBe("replaced"))
})

test("reconnects to the same player and room when the connection drops", async () => {
  await start({ rooms: true })
  const sockets = []
  server.httpServer.on("upgrade", (req, socket) => sockets.push(socket))
  const ada = player()
  ada.notify("hello")
  await vi.waitFor(() => expect(session(ada).room).toBeTypeOf("string"))
  const { playerId, room } = session(ada)

  sockets[0].destroy()

  await vi.waitFor(() =>
    expect(session(ada).players.filter((id) => id === playerId)).toHaveLength(
      2,
    ),
  )
  expect(session(ada)).toMatchObject({ playerId, room })
})

test("joins the room it is told to, and ends when the room doesn't exist", async () => {
  await start({ rooms: true })
  const host = player()
  host.notify("hello")
  await vi.waitFor(() => expect(session(host).room).toBeTypeOf("string"))

  const guest = player({ room: session(host).room })
  guest.notify("hello")
  await vi.waitFor(() => expect(session(guest).room).toBe(session(host).room))

  const lost = player({ room: "NOPE" })
  lost.notify("hello")
  await vi.waitFor(() => expect(session(lost).endedBy).toBe("roomMissing"))
})
