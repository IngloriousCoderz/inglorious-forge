import { once } from "node:events"

import { afterEach, expect, test, vi } from "vitest"
import { WebSocket } from "ws"

import { createServer } from "./server.js"

const silent = { info() {}, warn() {}, error() {} }
const KEY = "projector"

let server, port
const clients = []

afterEach(async () => {
  for (const client of clients.splice(0)) client.ws.terminate()
  await server?.close()
  server = null
})

async function start(options = {}) {
  server = createServer({
    mode: "relay",
    hostKey: KEY,
    logger: silent,
    ...options,
  })
  port = await server.listen()
  return server
}

async function connect(query = "") {
  const ws = new WebSocket(`ws://localhost:${port}/${query}`)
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

async function join(query = "") {
  const client = await connect(query)
  await vi.waitFor(() => expect(client.of("stateInit")).toHaveLength(1))
  const [{ playerId, token, room }] = client.of("stateInit")
  return { ...client, playerId, token, room }
}

async function host(query = "") {
  const client = await connect(`?role=host&key=${KEY}${query}`)
  await vi.waitFor(() => expect(client.of("stateInit")).toHaveLength(1))
  return { ...client, room: client.of("stateInit")[0].room }
}

test("needs a host key, and no game", () => {
  expect(() => createServer({ mode: "relay" })).toThrow(TypeError)
  expect(() => createServer({ mode: "relay", hostKey: KEY })).not.toThrow()
})

test("a player gets its identity but no state, the host its join and a request for the state", async () => {
  await start()
  const screen = await host()
  expect(screen.of("stateInit")[0]).toEqual({ type: "stateInit", room: "" })

  const ada = await join()
  expect(ada.of("stateInit")[0].payload).toBeUndefined()
  await vi.waitFor(() =>
    expect(screen.messages.slice(1)).toEqual([
      { type: "playerJoin", payload: { playerId: ada.playerId } },
      { type: "stateRequest", to: ada.playerId },
    ]),
  )

  screen.send({ type: "stateSync", payload: { score: 3 }, to: ada.playerId })
  await vi.waitFor(() =>
    expect(ada.of("stateSync")).toEqual([
      { type: "stateSync", payload: { score: 3 } },
    ]),
  )
})

test("players' events go to the host alone, stamped with who sent them", async () => {
  await start({ acceptedEvents: ["aim"] })
  const screen = await host()
  const ada = await join()
  const bob = await join()

  ada.send({ type: "aim", payload: { angle: 1, playerId: bob.playerId } })
  ada.send({ type: "hostBack" })
  ada.send({ type: "cheat" })
  await vi.waitFor(() => expect(screen.of("aim")).toHaveLength(1))
  expect(screen.of("aim")[0]).toEqual({
    type: "aim",
    payload: { angle: 1, playerId: ada.playerId },
    from: ada.playerId,
  })
  expect(bob.of("aim")).toEqual([])
  expect(screen.of("hostBack")).toEqual([])
  expect(screen.of("cheat")).toEqual([])
})

test("the host speaks to everyone, to everyone but one, or to one", async () => {
  await start()
  const screen = await host()
  const ada = await join()
  const bob = await join()

  screen.send({ type: "round", payload: 1 })
  screen.send({ type: "aim", payload: { angle: 1 }, except: ada.playerId })
  screen.send({ type: "hand", payload: ["ace"], to: bob.playerId })

  await vi.waitFor(() => expect(bob.of("hand")).toHaveLength(1))
  expect(bob.messages.slice(-3)).toEqual([
    { type: "round", payload: 1 },
    { type: "aim", payload: { angle: 1 } },
    { type: "hand", payload: ["ace"] },
  ])
  await vi.waitFor(() => expect(ada.of("round")).toHaveLength(1))
  expect(ada.of("aim")).toEqual([])
  expect(ada.of("hand")).toEqual([])
})

test("players hear when the host goes and comes back, and the new host catches up", async () => {
  await start()
  const first = await join()
  expect(first.of("hostMissing")).toHaveLength(1)

  const screen = await host()
  const second = await join()
  expect(second.of("hostMissing")).toEqual([])

  screen.ws.close()
  for (const player of [first, second]) {
    await vi.waitFor(() =>
      expect(player.of("hostMissing")).toHaveLength(1 + (player === first)),
    )
  }

  const next = await host()
  for (const player of [first, second]) {
    await vi.waitFor(() => expect(player.of("hostBack")).toHaveLength(1))
  }
  await vi.waitFor(() =>
    expect(next.messages.slice(1)).toEqual([
      { type: "playerJoin", payload: { playerId: first.playerId } },
      { type: "playerJoin", payload: { playerId: second.playerId } },
      { type: "stateRequest" },
    ]),
  )
})

test("a newer host replaces the older, and the players never miss it", async () => {
  await start()
  const ada = await join()
  const old = await host()
  const screen = await host()
  expect(await old.closed).toBe(4003)

  screen.send({ type: "round", payload: 2 })
  await vi.waitFor(() => expect(ada.of("round")).toHaveLength(1))
  expect(ada.of("hostMissing")).toHaveLength(1)
  expect(ada.of("hostBack")).toHaveLength(1)
})

test("a host with the wrong key is told so, and so is one on a server that keeps the store", async () => {
  await start()
  expect(await (await connect("?role=host&key=wrong")).closed).toBe(4005)
  expect(await (await connect("?role=host")).closed).toBe(4005)
  await server.close()

  server = createServer({ game: { entities: {} }, logger: silent, fps: 0 })
  port = await server.listen()
  expect(await (await connect(`?role=host&key=${KEY}`)).closed).toBe(4005)
})

test("a reconnecting player gets the state again from the host, without a new join", async () => {
  await start()
  const screen = await host()
  const ada = await join()
  const again = await join(`?token=${ada.token}`)
  expect(again.playerId).toBe(ada.playerId)
  expect(await ada.closed).toBe(4002)

  await vi.waitFor(() => expect(screen.of("stateRequest")).toHaveLength(2))
  expect(screen.of("playerJoin")).toHaveLength(1)
})

test("the host may send more and bigger messages than a player", async () => {
  await start({
    maxPayloadBytes: 100,
    rate: { perSecond: 1, burst: 2, graceSeconds: 60 },
  })
  const screen = await host()
  const ada = await join()

  for (let i = 0; i < 10; i++) screen.send({ type: "tick", payload: i })
  screen.send({ type: "stateSync", payload: { pad: "x".repeat(10_000) } })
  await vi.waitFor(() => expect(ada.of("stateSync")).toHaveLength(1))
  expect(ada.of("tick")).toHaveLength(10)

  ada.send({ type: "aim", payload: { pad: "x".repeat(200) } })
  expect(await ada.closed).toBe(1009)
})

test("rooms: only a host opens one, and a host may reopen its code", async () => {
  await start({ rooms: { idleSeconds: 0.05 } })
  expect(await (await connect()).closed).toBe(4004)

  const screen = await host()
  expect(screen.room).toMatch(/^[A-HJ-NP-Z]{4}$/)
  const ada = await join(`?room=${screen.room}`)
  expect(ada.room).toBe(screen.room)
  expect(server.rooms.get(screen.room).hasHost).toBe(true)

  ada.ws.close()
  screen.ws.close()
  await vi.waitFor(() => expect(server.rooms.size).toBe(0))

  const back = await host(`&room=${screen.room}`)
  expect(back.room).toBe(screen.room)
})

test("snapshots ask the host to send everyone the state", async () => {
  await start({ snapshotSeconds: 0.02 })
  const screen = await host()
  await vi.waitFor(() =>
    expect(screen.of("stateRequest").length).toBeGreaterThan(1),
  )
  expect(screen.of("stateRequest")[0]).toEqual({ type: "stateRequest" })
})
