import { v } from "@inglorious/utils/v.js"
import { beforeEach, expect, test, vi } from "vitest"

import { Engine } from "./engine.js"

const multiplayer = vi.hoisted(() => ({ configs: [] }))
vi.mock("@inglorious/store/client/multiplayer-middleware.js", () => ({
  multiplayerMiddleware: (config) => {
    multiplayer.configs.push(config)
    return (store) => store
  },
}))

vi.hoisted(() => {
  const noop = () => {}

  vi.stubGlobal("window", {
    AudioContext: class {
      constructor() {
        this.state = "running"
        this.destination = {}
      }
      resume() {}
      createGain() {
        return { gain: { value: 1 }, connect: noop }
      }
      createBufferSource() {
        return { connect: noop, start: noop, stop: noop }
      }
    },
    addEventListener: noop,
    removeEventListener: noop,
    cancelAnimationFrame: noop,
    requestAnimationFrame: noop,
    location: { hostname: "localhost", host: "localhost:3000", port: "3000" },
  })
})

beforeEach(() => {
  vi.stubGlobal("document", {
    body: { ownerDocument: { addEventListener: vi.fn() } },
  })
  vi.stubGlobal("navigator", { getGamepads: () => [] })
})

const config = (game = {}) => ({
  entities: { game: { type: "Game", devMode: false, ...game } },
})

test("it should compose a game type with the built-in game behavior", () => {
  const engine = new Engine({
    types: { Game: { birdHit: () => {} } },
    ...config(),
  })

  expect(Object.keys(engine._store.getType("Game")).sort()).toStrictEqual([
    "birdHit",
    "keyboardKeyUp",
    "pause",
    "pauseToggle",
    "quit",
    "resume",
  ])
})

test("it should compose a game type declared as a decorator", () => {
  const engine = new Engine({
    types: { Game: () => ({ create: () => {}, birdHit: () => {} }) },
    ...config(),
  })

  expect(Object.keys(engine._store.getType("Game")).sort()).toStrictEqual([
    "birdHit",
    "create",
    "keyboardKeyUp",
    "pause",
    "pauseToggle",
    "quit",
    "resume",
  ])
})

test("it should keep the built-in pause and resume events", () => {
  const engine = new Engine(config())

  engine._store.notify("pause")
  engine._store.update()
  expect(engine.getState().game.paused).toBe(true)

  engine._store.notify("resume")
  engine._store.update()
  expect(engine.getState().game.paused).toBe(false)
})

test("it should take events from outside the game", () => {
  const engine = new Engine(config())

  engine.notify("pause")
  engine.update(1 / 60)

  expect(engine.getState().game.paused).toBe(true)
})

test("it should let the game override the default game size", () => {
  const engine = new Engine(config({ size: v(512, 0, 288) }))

  expect(engine.getState().game.size).toStrictEqual(v(512, 0, 288))
})

test("it should append the game systems to the default ones", () => {
  const update = vi.fn()
  const engine = new Engine({ ...config(), systems: [{ update }] })

  engine.update(1 / 60)

  expect(update).toHaveBeenCalled()
})

test("it should keep the game's own multiplayer blacklist next to the core events", () => {
  new Engine(
    config({ multiplayer: { serverUrl: "ws://x", blacklist: ["chatType"] } }),
  )

  const { blacklist, serverUrl } = multiplayer.configs.at(-1)
  expect(serverUrl).toBe("ws://x")
  expect(blacklist).toContain("chatType")
  expect(blacklist).toContain("update")
})

test("it should keep a host's key out of the state it sends the players", () => {
  const engine = new Engine(
    config({
      multiplayer: { serverUrl: "ws://x", role: "host", hostKey: "secret" },
    }),
  )

  expect(multiplayer.configs.at(-1).hostKey).toBe("secret")
  expect(engine.getState().game.multiplayer).toEqual({
    serverUrl: "ws://x",
    role: "host",
  })
})

test("it should read the current state", () => {
  const engine = new Engine(config({ score: 0 }))

  expect(engine.getState().game.score).toBe(0)
})

test("it should copy each entity before an event changes it, so past states keep their crowds", () => {
  const Crowd = { update: (entity) => (entity.x[0] += 1) }
  const engine = new Engine({
    ...config(),
    types: { Crowd },
    entities: { crowd: { type: "Crowd", x: new Float32Array([0]) } },
  })

  const before = engine.getState().crowd
  engine.update(1 / 60)

  expect(before.x[0]).toBe(0)
  expect(engine.getState().crowd.x[0]).toBe(1)
})

test("it should let the game choose structural sharing", () => {
  const Crowd = { update: (entity) => (entity.x[0] += 1) }
  const engine = new Engine({
    ...config(),
    updateStrategy: "structural-sharing",
    types: { Crowd },
    entities: { crowd: { type: "Crowd", x: new Float32Array([0]) } },
  })

  const before = engine.getState().crowd
  engine.update(1 / 60)

  // The proxy passes typed arrays through, so the past shares the live one.
  expect(before.x[0]).toBe(1)
})

test("it should draw the world as the frame's events left it", () => {
  const drawn = []
  const engine = new Engine({
    ...config(),
    types: { Ball: { update: (ball) => void (ball.x += 1) } },
    entities: { ...config().entities, ball: { type: "Ball", x: 0 } },
    renderers: [(entities) => drawn.push(entities.ball.x)],
  })

  engine.update(1 / 60)
  engine.update(1 / 60)

  expect(drawn).toStrictEqual([1, 2])
})

test("it should draw without copying what nothing changed", () => {
  const drawn = []
  const engine = new Engine({
    ...config(),
    entities: { ...config().entities, wall: { type: "Wall" } },
    types: { Wall: {} },
    renderers: [(entities) => drawn.push(entities.wall)],
  })

  engine.update(1 / 60)
  engine.update(1 / 60)

  expect(drawn[0]).toBe(drawn[1])
})

test("it should not draw the frame a game quits in", () => {
  const render = vi.fn()
  const engine = new Engine({ ...config(), renderers: [render] })

  engine._store.notify("quit")
  engine.update(1 / 60)

  expect(render).not.toHaveBeenCalled()
})

test("it should stop when a game asks to quit", () => {
  const engine = new Engine(config())

  engine._store.notify("quit")
  engine.update(1 / 60)

  expect(engine.getState().game.quit).toBe(true)
})

test("it should stop the loop on the frame a quit is answered", () => {
  const engine = new Engine(config())
  engine.stop = vi.fn()

  engine._store.notify("quit")
  engine.update(1 / 60)

  expect(engine.stop).toHaveBeenCalled()
})

test("it should not move the world after a quit has been answered", () => {
  const update = vi.fn()
  const engine = new Engine({ ...config(), systems: [{ update }] })

  engine._store.notify("quit")
  engine.update(1 / 60)
  update.mockClear()

  engine.update(1 / 60)
  engine.update(1 / 60)

  expect(update).not.toHaveBeenCalled()
})

test("it should keep running when nobody has asked to quit", () => {
  const stop = vi.fn()
  const engine = new Engine(config())

  engine.stop = stop
  engine.update(1 / 60)

  expect(stop).not.toHaveBeenCalled()
})

test("an update should process the queue once", () => {
  const engine = new Engine(config())
  const updates = vi.spyOn(engine._store, "update")

  engine.update(1 / 60)

  expect(updates).toHaveBeenCalledTimes(1)
})

test("an update should be heard once, not once for the notify and once for the pass", () => {
  let heard = 0
  const engine = new Engine({
    types: { Ear: { update: () => (heard += 1) } },
    entities: {
      game: { type: "Game", devMode: false },
      ear: { type: "Ear" },
    },
  })

  engine.update(1 / 60)

  expect(heard).toBe(1)
})

/** A page that can be hidden and shown again, telling whoever listens. */
function stubbedPage() {
  const page = { hidden: false, listeners: {} }
  vi.stubGlobal("document", {
    get visibilityState() {
      return page.hidden ? "hidden" : "visible"
    },
    body: { ownerDocument: { addEventListener: vi.fn() } },
    addEventListener: (name, handler) => (page.listeners[name] = handler),
    removeEventListener: (name, handler) => {
      if (page.listeners[name] === handler) delete page.listeners[name]
    },
  })
  page.turn = (hidden) => {
    page.hidden = hidden
    page.listeners.visibilitychange?.()
  }
  return page
}

test("a hidden page should be heard at once, without waiting for a frame", () => {
  const page = stubbedPage()
  const heard = []
  const engine = new Engine({
    types: { Game: { visibilityChange: (_, state) => heard.push(state) } },
    ...config(),
  })
  engine.start()

  page.turn(true)

  expect(heard).toStrictEqual(["hidden"])
  engine.stop()
})

test("a page shown again should skip the time away and be heard in the next frame", () => {
  const page = stubbedPage()
  const heard = []
  const engine = new Engine({
    types: { Game: { visibilityChange: (_, state) => heard.push(state) } },
    ...config(),
  })
  engine.start()
  engine._loop.skipGap = vi.fn()

  page.turn(true)
  page.turn(false)
  expect(engine._loop.skipGap).toHaveBeenCalled()
  expect(heard).toStrictEqual(["hidden"])

  engine.update(1 / 60)
  expect(heard).toStrictEqual(["hidden", "visible"])
  engine.stop()
})

test("a hidden page should not pause the game", () => {
  const page = stubbedPage()
  const engine = new Engine(config())
  engine.start()

  page.turn(true)
  page.turn(false)
  engine.update(1 / 60)

  expect(engine.getState().game.paused).toBeFalsy()
  engine.stop()
})

test("a stopped game should stop listening to the page", () => {
  const page = stubbedPage()
  const engine = new Engine(config())
  engine.start()

  engine.stop()

  expect(page.listeners.visibilitychange).toBeUndefined()
})
