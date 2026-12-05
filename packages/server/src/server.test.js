import { execFile } from "node:child_process"
import { once } from "node:events"
import { mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { afterEach, expect, test, vi } from "vitest"
import { WebSocket } from "ws"

import { createServer } from "./server.js"

const silent = { info() {}, warn() {}, error() {} }

const game = {
  types: {
    Counter: {
      counterIncrease(entity, { playerId }) {
        entity.count += 1
        entity.lastBy = playerId
      },
      update(entity, dt) {
        entity.ticks += 1
        entity.dt = dt
      },
    },
  },
  entities: { counter: { type: "Counter", count: 0, ticks: 0 } },
}

let server, port
const clients = []

afterEach(async () => {
  for (const client of clients.splice(0)) client.ws.terminate()
  await server?.close()
  server = null
})

async function start(options = {}) {
  server = createServer({ game, logger: silent, fps: 0, ...options })
  port = await server.listen()
  return server
}

async function connect(query = "", options) {
  const ws = new WebSocket(`ws://localhost:${port}/${query}`, options)
  const messages = []
  ws.on("message", (raw) => messages.push(JSON.parse(raw)))
  const closed = once(ws, "close").then(([code]) => code)
  const client = {
    ws,
    messages,
    closed,
    send: (event) => ws.send(JSON.stringify(event)),
    of: (type) => messages.filter((message) => message.type === type),
  }
  clients.push(client)
  await once(ws, "open")
  return client
}

async function join(query) {
  const client = await connect(query)
  await vi.waitFor(() => expect(client.of("stateInit")).toHaveLength(1))
  const [{ playerId, token, room }] = client.of("stateInit")
  return { ...client, playerId, token, room }
}

const counter = (room = "") => server.rooms.get(room).store.getState().counter

test("sends the state, the player's identity and everyone's joins", async () => {
  await start()
  const ada = await join()
  const [init] = ada.of("stateInit")
  expect(init.payload.counter.count).toBe(0)
  expect(init.room).toBe("")
  expect(ada.playerId).not.toBe(ada.token)

  const bob = await join()
  await vi.waitFor(() =>
    expect(ada.of("playerJoin").map(({ payload }) => payload)).toEqual([
      { playerId: ada.playerId },
      { playerId: bob.playerId },
    ]),
  )
})

test("stamps the sender on each event and relays it to the others", async () => {
  await start()
  const ada = await join()
  const bob = await join()

  ada.send({ type: "counterIncrease", payload: { playerId: bob.playerId } })
  await vi.waitFor(() => expect(bob.of("counterIncrease")).toHaveLength(1))
  expect(bob.of("counterIncrease")[0].payload).toEqual({
    playerId: ada.playerId,
  })
  expect(ada.of("counterIncrease")).toEqual([])

  bob.send({ type: "counterIncrease" })
  await vi.waitFor(() => expect(ada.of("counterIncrease")).toHaveLength(1))
  expect(ada.of("counterIncrease")[0].payload).toEqual({
    playerId: bob.playerId,
  })

  server.rooms.get("").store.update()
  expect(counter()).toMatchObject({ count: 2, lastBy: bob.playerId })
})

test("never accepts the server's own events, nor those outside acceptedEvents", async () => {
  await start({ acceptedEvents: ["counterIncrease", "playerJoin"] })
  const ada = await join()
  const bob = await join()

  bob.send({ type: "playerJoin", payload: { playerId: "fake" } })
  bob.send({ type: "update", payload: 1 })
  bob.send({ type: "add", payload: { id: "evil", type: "Counter" } })
  bob.send("not even an event")
  bob.send({ type: "counterIncrease" })

  await vi.waitFor(() => expect(ada.of("counterIncrease")).toHaveLength(1))
  expect(ada.of("playerJoin")).toHaveLength(2)
  expect(ada.messages.map(({ type }) => type)).toEqual([
    "stateInit",
    "playerJoin",
    "playerJoin",
    "counterIncrease",
  ])
})

test("lets a predicate decide which events are accepted", async () => {
  await start({ acceptedEvents: ({ payload }) => payload?.isFair })
  const ada = await join()
  const bob = await join()

  bob.send({ type: "counterIncrease", payload: { isFair: false } })
  bob.send({ type: "counterIncrease", payload: { isFair: true } })
  await vi.waitFor(() => expect(ada.of("counterIncrease")).toHaveLength(1))
  expect(ada.of("counterIncrease")[0].payload.isFair).toBe(true)
})

test("gives a newcomer the events already relayed to the others", async () => {
  await start()
  const ada = await join()
  const watcher = await join()
  ada.send({ type: "counterIncrease" })
  await vi.waitFor(() => expect(watcher.of("counterIncrease")).toHaveLength(1))
  expect(counter().count).toBe(0)

  const bob = await join()
  expect(bob.of("stateInit")[0].payload.counter.count).toBe(1)
})

test("a reconnecting token keeps its player, and a newer socket replaces the older", async () => {
  await start()
  const watcher = await join()
  const ada = await join()

  const again = await join(`?token=${ada.token}`)
  expect(again.playerId).toBe(ada.playerId)
  expect(again.token).toBe(ada.token)
  expect(await ada.closed).toBe(4002)
  expect(watcher.of("playerLeave")).toEqual([])
  expect(watcher.of("playerJoin")).toHaveLength(2)

  again.ws.close()
  await vi.waitFor(() =>
    expect(watcher.of("playerLeave")[0]?.payload).toEqual({
      playerId: ada.playerId,
    }),
  )
  const back = await join(`?token=${ada.token}`)
  expect(back.playerId).toBe(ada.playerId)
  await vi.waitFor(() => expect(watcher.of("playerJoin")).toHaveLength(3))
})

test("an unknown token gets a new player", async () => {
  await start()
  const ada = await join("?token=made-up")
  expect(ada.token).not.toBe("made-up")
})

test("reserves a disconnected player's slot against the cap until it expires", async () => {
  let time = 0
  await start({ maxPlayers: 2, reserveSeconds: 60, now: () => time })
  const watcher = await join()
  const ada = await join()
  expect(await (await connect()).closed).toBe(4001)

  ada.ws.close()
  await vi.waitFor(() => expect(watcher.of("playerLeave")).toHaveLength(1))
  expect(await (await connect()).closed).toBe(4001)

  time = 60_000
  const bob = await join()
  expect(bob.playerId).not.toBe(ada.playerId)
})

test("rooms: a new code for those asking none, shared by those asking it", async () => {
  await start({ rooms: true })
  const host = await join()
  expect(host.room).toMatch(/^[A-HJ-NP-Z]{4}$/)

  const guest = await join(`?room=${host.room.toLowerCase()}`)
  expect(guest.room).toBe(host.room)
  guest.send({ type: "counterIncrease" })
  await vi.waitFor(() => expect(host.of("counterIncrease")).toHaveLength(1))

  const other = await join()
  expect(other.room).not.toBe(host.room)
  await vi.waitFor(() => expect(other.of("playerJoin")).toHaveLength(1))
  expect(other.of("counterIncrease")).toEqual([])

  expect(await (await connect("?room=NOPE")).closed).toBe(4004)
})

test("rooms: each room starts from its own copy of the game", async () => {
  await start({ rooms: true })
  const a = await join()
  const b = await join()
  a.send({ type: "counterIncrease" })
  await vi.waitFor(() => {
    server.rooms.get(a.room).store.update()
    expect(counter(a.room).count).toBe(1)
  })
  expect(counter(a.room).count).toBe(1)
  expect(counter(b.room).count).toBe(0)
  expect(game.entities.counter.count).toBe(0)
})

test("rooms: a game function makes each room's config from its code", async () => {
  const seen = []
  await start({
    rooms: true,
    game: (room) => {
      seen.push(room)
      return { entities: { info: { room } } }
    },
  })
  const a = await join()
  expect(a.of("stateInit")[0].payload.info).toEqual({
    id: "info",
    room: a.room,
  })
  expect(seen).toEqual([a.room])
})

test("rooms: drops a room left empty for idleSeconds", async () => {
  await start({ rooms: { idleSeconds: 0.05 } })
  const a = await join()
  a.ws.close()
  await vi.waitFor(() => expect(server.rooms.size).toBe(0))
})

test("ticks every room, notifying update with the seconds passed", async () => {
  await start({ fps: 100 })
  await vi.waitFor(() => expect(counter().ticks).toBeGreaterThan(3))
  expect(counter().dt).toBeGreaterThan(0)
  expect(counter().dt).toBeLessThanOrEqual(0.25)
})

test("snapshots send everyone the whole state", async () => {
  await start({ snapshotSeconds: 0.02 })
  const ada = await join()
  await vi.waitFor(() => expect(ada.of("stateSync").length).toBeGreaterThan(1))
  expect(ada.of("stateSync")[0].payload.counter.type).toBe("Counter")
})

test("closes a socket that keeps flooding past the rate", async () => {
  await start({ rate: { perSecond: 1, burst: 2, graceSeconds: 0.05 } })
  const watcher = await join()
  const flooder = await join()
  const flood = setInterval(() => flooder.send({ type: "counterIncrease" }), 5)
  expect(await flooder.closed).toBe(4008)
  clearInterval(flood)
  expect(watcher.of("counterIncrease")).toHaveLength(2)
})

test("closes a socket sending a message over maxPayloadBytes", async () => {
  await start({ maxPayloadBytes: 100 })
  const ada = await join()
  ada.send({ type: "counterIncrease", payload: { pad: "x".repeat(200) } })
  expect(await ada.closed).toBe(1009)
})

test("cuts a socket that stops answering pings", async () => {
  await start({ heartbeatSeconds: 0.03 })
  const ada = await connect("", { autoPong: false })
  expect(await ada.closed).toBe(1006)
})

test("attaches to a server of one's own, on a path, and leaves it open on close", async () => {
  const { createServer: createHttpServer } = await import("node:http")
  const http = createHttpServer((req, res) => res.end("hello"))
  await new Promise((resolve) => http.listen(0, resolve))
  port = http.address().port

  server = createServer({ game, server: http, path: "/ws", logger: silent })
  const ada = await join("ws")
  expect(ada.playerId).toBeTypeOf("string")
  expect(await (await fetch(`http://localhost:${port}/`)).text()).toBe("hello")

  await server.close()
  server = null
  expect(http.listening).toBe(true)
  await new Promise((resolve) => http.close(resolve))
})

test("needs a game", () => {
  expect(() => createServer()).toThrow(TypeError)
})

test("the CLI starts an empty game when given none, for `pnpm start`", async () => {
  const cli = fileURLToPath(new URL("./cli.js", import.meta.url))
  const child = execFile("node", [cli], { env: { ...process.env, PORT: "0" } })
  try {
    const output = await new Promise((resolve) => {
      let text = ""
      child.stdout.on("data", (chunk) => {
        text += chunk
        if (text.includes("listening")) resolve(text)
      })
    })
    port = Number(output.match(/:(\d+)/)[1])
    const ada = await join()
    expect(ada.of("stateInit")[0].payload).toEqual({})
  } finally {
    child.kill()
  }
})

test("the CLI resolves the game against the working directory", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "inglorious-server-"))
  await writeFile(
    path.join(folder, "game.js"),
    `export default { entities: { hello: { greeting: "hi" } } }`,
  )
  const cli = fileURLToPath(new URL("./cli.js", import.meta.url))
  const child = execFile("node", [cli, "./game.js"], {
    cwd: folder,
    env: { ...process.env, PORT: "0" },
  })
  try {
    const [output] = await once(child.stdout, "data")
    port = Number(String(output).match(/:(\d+)/)[1])
    const ada = await join()
    expect(ada.of("stateInit")[0].payload.hello.greeting).toBe("hi")
  } finally {
    child.kill()
  }
})
