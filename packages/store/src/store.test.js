import process from "node:process"

import { describe, expect, test, vi } from "vitest"

import { createStore, defineType } from "./store.js"

test("it should process events by mutating state inside handlers", () => {
  const config = {
    types: {
      Cat: {
        feed(entity) {
          entity.isFed = true
        },
      },
    },
    entities: {
      kitty1: { type: "Cat" },
    },
  }
  const afterState = {
    kitty1: {
      id: "kitty1",
      type: "Cat",
      isFed: true,
    },
  }

  const store = createStore(config)
  store.notify("feed")
  store.update()

  const state = store.getState()
  expect(state).toStrictEqual(afterState)
})

test("it should process an event queue in the same update cycle", () => {
  const config = {
    types: {
      Cat: {
        feed(entity) {
          entity.isFed = true
        },
        update(entity) {
          entity.isMeowing = true
        },
      },
    },

    entities: {
      kitty1: { type: "Cat" },
    },
  }
  const afterState = {
    kitty1: {
      id: "kitty1",
      type: "Cat",
      isFed: true,
      isMeowing: true,
    },
  }

  const store = createStore(config)
  store.notify("feed")
  store.notify("update")
  store.update()

  const state = store.getState()
  expect(state).toStrictEqual(afterState)
})

test("it should send an event from an entity and process it in the same update cycle in batched mode", () => {
  const config = {
    types: {
      Doggo: {
        update(entity, dt, api) {
          api.notify("bark")
        },
      },
      Cat: {
        bark(entity) {
          entity.position = "far"
        },
      },
    },

    entities: {
      doggo1: { type: "Doggo" },
      kitty1: { type: "Cat", position: "near" },
    },

    updateMode: "manual",
  }
  const afterState = {
    doggo1: { id: "doggo1", type: "Doggo" },
    kitty1: { id: "kitty1", type: "Cat", position: "far" },
  }

  const store = createStore(config)
  const api = { notify: store.notify }
  store.notify("update")
  store.update(api)

  const state = store.getState()
  expect(state).toStrictEqual(afterState)
})

test("it should add an entity via an 'add' event", () => {
  const config = {
    types: {
      Cat: {},
    },
    entities: {},
  }
  const newEntity = { id: "kitty1", type: "Cat" }
  const afterState = {
    kitty1: { id: "kitty1", type: "Cat" },
  }

  const store = createStore(config)
  store.notify("add", newEntity)
  store.update()

  const state = store.getState()
  expect(state).toStrictEqual(afterState)
})

test("it should remove an entity via a 'remove' event", () => {
  const config = {
    types: {},
    entities: {
      kitty1: { type: "Cat" },
    },
  }
  const store = createStore(config)

  store.notify("remove", "kitty1")
  store.update()

  const state = store.getState()
  expect(state.kitty1).toBeUndefined()
})

test("it should change an entity's behavior via setType", () => {
  const Caterpillar = {
    eat(entity) {
      entity.isFull = true
    },
  }
  const Butterfly = {
    fly(entity) {
      entity.hasFlown = true
    },
  }

  const config = {
    types: {
      Bug: Caterpillar,
    },

    entities: {
      bug: { type: "Bug" },
    },
  }

  const store = createStore(config)

  store.notify("eat")
  store.update()

  expect(store.getState()).toStrictEqual({
    bug: { id: "bug", type: "Bug", isFull: true },
  })

  store.setType("Bug", [Caterpillar, Butterfly])
  store.notify("fly")
  store.update()
  expect(store.getState()).toStrictEqual({
    bug: { id: "bug", type: "Bug", isFull: true, hasFlown: true },
  })
})

test("it should notify subscribers when setType replaces a type, not when it adds one", () => {
  const store = createStore({
    types: { Bug: {} },
    entities: { bug: { type: "Bug" } },
  })
  const listener = vi.fn()
  store.subscribe(listener)

  store.setType("Moth", {})
  expect(listener).not.toHaveBeenCalled()

  store.setType("Bug", { render: () => "new" })
  expect(listener).toHaveBeenCalledTimes(1)
})

test("it should create the entities of a type added after them, not of a replaced one", () => {
  const create = vi.fn((entity) => {
    entity.isCreated = true
  })
  const store = createStore({
    types: { Bug: { create } },
    entities: { page: { type: "Page" }, bug: { type: "Bug" } },
  })
  store.update()
  expect(create).toHaveBeenCalledTimes(1)

  store.setType("Page", { create })
  store.setType("Bug", { create })
  store.update()

  expect(create).toHaveBeenCalledTimes(2)
  expect(store.getState().page.isCreated).toBe(true)
})

test("it should auto-create entities when autoCreateEntities is enabled", () => {
  const config = {
    types: {
      Game: {},
      Player: {},
    },
    entities: {
      player1: { type: "Player" },
    },
    autoCreateEntities: true,
  }

  const store = createStore(config)
  const state = store.getState()

  expect(state.game).toStrictEqual({
    id: "game",
    type: "Game",
  })

  expect(state.player).toBeUndefined()
  expect(state.player1).toStrictEqual({
    id: "player1",
    type: "Player",
  })
})

const HALTED = {
  types: {
    Game: [
      {
        update(entity) {
          entity.frames = (entity.frames ?? 0) + 1
        },
      },
    ],
    Overlay: [
      {
        update(entity) {
          entity.frames++
        },
      },
    ],
  },
  entities: {
    game: { type: "Game", frames: 0 },
    overlay: { type: "Overlay", frames: 0, updatesWhilePaused: true },
  },
}

describe.each(["structural-sharing", "copy-on-dispatch"])(
  "reset with %s",
  (updateStrategy) => {
    function createResettable(config) {
      const lifecycle = []
      const Counter = {
        create(entity) {
          lifecycle.push(`create ${entity.id}`)
          entity.count ??= 0
        },
        increment(entity) {
          entity.count++
        },
        destroy(entity) {
          lifecycle.push(`destroy ${entity.id} at ${entity.count}`)
        },
      }
      const store = createStore({
        types: { Counter },
        entities: { counter: { type: "Counter" } },
        updateStrategy,
        ...config,
      })
      return { store, lifecycle }
    }

    test("it should destroy every entity, then create the initial ones", () => {
      const { store, lifecycle } = createResettable()
      store.notify("add", { id: "extra", type: "Counter" })
      store.notify("increment")
      lifecycle.length = 0

      store.reset()

      expect(lifecycle.slice(0, 2).sort()).toEqual([
        "destroy counter at 1",
        "destroy extra at 1",
      ])
      expect(lifecycle.slice(2)).toEqual(["create counter"])
      expect(store.getState()).toEqual({
        counter: { id: "counter", type: "Counter", count: 0 },
      })

      store.notify("increment")
      expect(store.getEntity("counter").count).toBe(1)
    })

    test("it should tell the subscribers once, with the initial state", () => {
      const { store } = createResettable()
      store.notify("increment")
      const seen = []
      store.subscribe(() => seen.push(store.getEntity("counter")?.count))

      store.reset()

      expect(seen).toEqual([0])
    })

    test("it should put back an entity that was removed", () => {
      const { store } = createResettable()
      store.notify("remove", "counter")

      store.reset()

      expect(store.getEntity("counter").count).toBe(0)
    })

    test("it should drop what was queued, and create on the next manual update", () => {
      const { store, lifecycle } = createResettable({ updateMode: "manual" })
      store.update()
      store.notify("increment")
      lifecycle.length = 0

      store.reset()
      expect(lifecycle).toEqual(["destroy counter at 0"])

      store.update()
      expect(lifecycle).toEqual(["destroy counter at 0", "create counter"])
      expect(store.getEntity("counter").count).toBe(0)
    })
  },
)

test("it should halt updates for every type", () => {
  const store = createStore(HALTED)

  store.notify("update")
  store.notify("pause")
  store.update()
  store.notify("update")
  store.update()

  expect(store.getState().game.frames).toBe(1)
})

test("it should keep updating an entity that says it updates while paused", () => {
  const store = createStore(HALTED)

  store.notify("pause")
  store.update()
  store.notify("update")
  store.update()

  expect(store.getState().game.frames).toBe(0)
  expect(store.getState().overlay.frames).toBe(1)
})

test("it should resume updates", () => {
  const store = createStore(HALTED)

  store.notify("pause")
  store.notify("resume")
  store.update()
  store.notify("update")
  store.update()

  expect(store.getState().game.frames).toBe(1)
  expect(store.getState().overlay.frames).toBe(1)
})

test("it should keep handling other events while halted", () => {
  const config = {
    types: {
      Game: [
        { update() {} },
        {
          press(entity) {
            entity.presses = (entity.presses ?? 0) + 1
          },
        },
      ],
    },
    entities: { game: { type: "Game" } },
  }
  const store = createStore(config)

  store.notify("pause")
  store.update()

  store.notify("press")
  store.update()

  expect(store.getState().game.presses).toBe(1)
})

test("it should tell everything when an entity leaves, not just the thing itself", () => {
  const heard = []
  const config = {
    types: {
      Game: {
        remove(entity, id) {
          heard.push(id)
        },
      },
      Thing: {},
    },
    entities: {
      game: { type: "Game" },
      brick1: { type: "Thing" },
      brick2: { type: "Thing" },
    },
  }
  const store = createStore(config)

  store.notify("remove", "brick1")
  store.update()

  expect(heard).toStrictEqual(["brick1"])
  expect(store.getState().brick1).toBeUndefined()
})

test("it should say when an entity joins as well", () => {
  const heard = []
  const config = {
    types: {
      Game: {
        add(entity, id) {
          heard.push(id)
        },
      },
      Thing: {},
    },
    entities: { game: { type: "Game" } },
  }
  const store = createStore(config)

  store.notify("add", { id: "brick1", type: "Thing" })
  store.update()

  expect(heard).toStrictEqual([{ id: "brick1", type: "Thing" }])
})

test("it should tell a thing about its own destruction, with the thing still readable", () => {
  const seen = []
  const held = { on: "the document" }
  const Thing = {
    destroy(entity) {
      seen.push([entity.id, entity.hp, held.on])

      held.on = null
    },
  }
  const config = {
    types: { Thing },
    entities: { brick1: { type: "Thing", hp: 2 } },
  }
  const store = createStore(config)

  store.notify("remove", "brick1")
  store.update()

  expect(seen).toStrictEqual([["brick1", 2, "the document"]])
  expect(held.on).toBeNull()
  expect(store.getState().brick1).toBeUndefined()
})

test("it should not require a thing to have a destructor", () => {
  const config = {
    types: { Thing: {} },
    entities: { brick1: { type: "Thing" } },
  }
  const store = createStore(config)

  expect(() => {
    store.notify("remove", "brick1")
    store.update()
  }).not.toThrow()

  expect(store.getState().brick1).toBeUndefined()
})

test("it should merge a new configuration into a thing that is already standing", () => {
  let created = 0
  const config = {
    types: {
      Thing: {
        create() {
          created++
        },
      },
    },
    entities: { brick1: { type: "Thing", hp: 2, note: "as it was" } },
  }
  const store = createStore(config)

  store.update()
  store.getState().brick1.hp = 1
  store.notify("patch", { id: "brick1", note: "as it is now" })
  store.update()

  expect(created).toBe(1)
  expect(store.getState().brick1.hp).toBe(1)
  expect(store.getState().brick1.note).toBe("as it is now")
})

test("it should set a field named as nothing to nothing rather than leaving it", () => {
  const config = {
    types: { Keyboard: {} },
    entities: {
      keyboard: {
        type: "Keyboard",
        mapping: { Escape: "quit", ArrowUp: "up" },
      },
    },
  }
  const store = createStore(config)

  store.update()
  store.notify("patch", {
    id: "keyboard",
    mapping: { Escape: "pause", ArrowUp: undefined },
  })
  store.update()

  const { mapping } = store.getState().keyboard

  expect(mapping.Escape).toBe("pause")
  expect(Object.hasOwn(mapping, "ArrowUp")).toBe(true)
  expect(mapping.ArrowUp).toBeUndefined()
})

test("it should move a patched thing to the handlers of its new type", () => {
  const heard = []
  const config = {
    types: {
      Menu: { tap: () => heard.push("Menu") },
      World: { tap: () => heard.push("World") },
    },
    entities: { thing: { type: "Menu" } },
  }
  const store = createStore(config)

  store.update()
  store.notify("tap")
  store.update()

  store.notify("patch", { id: "thing", type: "World" })
  store.update()
  store.notify("tap")
  store.update()

  expect(heard).toStrictEqual(["Menu", "World"])
})

test("it should ignore a configuration for something that is not there", () => {
  const config = { types: { Thing: {} }, entities: {} }
  const store = createStore(config)

  store.update()

  expect(() => {
    store.notify("patch", { id: "nowhere", hp: 1 })
    store.update()
  }).not.toThrow()
})

test("it should install a replacement on a standing thing, dropping what it does not mention", () => {
  const config = {
    types: { Thing: {} },
    entities: { brick1: { type: "Thing", hp: 2, note: "as it was", layer: 3 } },
  }
  const store = createStore(config)

  store.update()
  store.notify("replace", { id: "brick1", type: "Thing", hp: 1 })
  store.update()

  expect(store.getState().brick1.hp).toBe(1)
  expect(Object.hasOwn(store.getState().brick1, "note")).toBe(false)
  expect(Object.hasOwn(store.getState().brick1, "layer")).toBe(false)
  expect(store.getState().brick1.id).toBe("brick1")
})

test("it should not run the lifecycle again when a thing is patched or replaced", () => {
  const seen = []
  const config = {
    types: {
      Thing: {
        create: () => seen.push("create"),
        destroy: () => seen.push("destroy"),
      },
    },
    entities: { brick1: { type: "Thing" } },
  }
  const store = createStore(config)

  store.update()
  store.notify("patch", { id: "brick1", hp: 1 })
  store.update()
  store.notify("replace", { id: "brick1", hp: 2 })
  store.update()

  expect(seen).toStrictEqual(["create"])
})

test("it should move a replaced thing to the handlers of its new type", () => {
  const heard = []
  const config = {
    types: {
      Menu: { tap: () => heard.push("Menu") },
      World: { tap: () => heard.push("World") },
    },
    entities: { thing: { type: "Menu" } },
  }
  const store = createStore(config)

  store.update()
  store.notify("replace", { id: "thing", type: "World" })
  store.update()
  store.notify("tap")
  store.update()

  expect(heard).toStrictEqual(["World"])
})

test("it should ignore a patch or a replacement for something that is not there", () => {
  const store = createStore({ types: { Thing: {} }, entities: {} })

  store.update()

  expect(() => {
    store.notify("patch", { id: "nowhere", hp: 1 })
    store.notify("replace", { id: "nowhere", hp: 1 })
    store.update()
  }).not.toThrow()
})

test("it should read one entity by its id", () => {
  const store = createStore({
    entities: { user: { id: "user", type: "User", name: "Ada" } },
  })

  expect(store.getEntity("user")).toMatchObject({ name: "Ada" })
})

test("it should answer with undefined for an entity that is not there", () => {
  const store = createStore({
    entities: { user: { id: "user", type: "User" } },
  })

  expect(store.getEntity("nobody")).toBeUndefined()
})

test("it should say the same thing as the api does during a handler", () => {
  const store = createStore({
    entities: { user: { id: "user", type: "User", name: "Ada" } },
    types: {
      User: {
        read() {
          seen = store.getEntity("user").name
        },
      },
    },
  })

  let seen
  store.notify("read", { id: "user" })

  expect(seen).toBe("Ada")
})

test("middlewares wrap the store, the first one outermost", () => {
  const calls = []
  const withLog = (name) => (store) => {
    const next = store.dispatch
    store.dispatch = (event) => {
      calls.push(`${name}:${event.type}`)
      return next(event)
    }
    return store
  }

  const store = createStore({
    types: { Counter: { increment: (entity) => entity.value++ } },
    entities: { counter: { type: "Counter", value: 0 } },
    middlewares: [withLog("outer"), withLog("inner")],
  })
  store.notify("increment")

  expect(calls).toEqual(["outer:increment", "inner:increment"])
  expect(store.getState().counter.value).toBe(1)
})

test("middlewares can stop an event", () => {
  const blockReset = (store) => {
    const next = store.dispatch
    store.dispatch = (event) => {
      if (event.type !== "reset") return next(event)
    }
    return store
  }

  const store = createStore({
    types: {
      Counter: {
        increment: (entity) => entity.value++,
        reset: (entity) => (entity.value = 0),
      },
    },
    entities: { counter: { type: "Counter", value: 0 } },
    middlewares: [blockReset],
  })
  store.notify("increment")
  store.notify("reset")

  expect(store.getState().counter.value).toBe(1)
})

test("middlewares can wrap any part of the store, and handlers notify through them", () => {
  const seen = []
  let renders = 0
  const countRenders = (store) => {
    const subscribe = store.subscribe
    store.subscribe = (listener) =>
      subscribe(() => {
        renders++
        listener()
      })
    return store
  }
  const logEvents = (store) => {
    const next = store.dispatch
    store.dispatch = (event) => {
      seen.push(event.type)
      return next(event)
    }
    return store
  }

  const store = createStore({
    types: {
      Counter: {
        increment(entity, payload, api) {
          entity.value++
          api.notify("incremented")
        },
        incremented() {},
      },
    },
    entities: { counter: { type: "Counter", value: 0 } },
    middlewares: [countRenders, logEvents],
  })
  store.subscribe(() => {})
  store.notify("increment")

  expect(seen).toEqual(["increment", "incremented"])
  expect(renders).toBeGreaterThan(0)
})

test("defineType should hand back the behavior it is given, which the store then runs", () => {
  const Counter = defineType()({
    renderValue(props) {
      return `${props.value}`
    },
    render(entity) {
      return this.renderValue({ value: entity.value })
    },
    increment(entity) {
      entity.value++
    },
  })

  const store = createStore({
    types: { Counter },
    entities: { counter: { type: "Counter", value: 1 } },
  })
  store.notify("#counter:increment")

  expect(store.getState().counter.value).toBe(2)
  expect(Counter.render(store.getState().counter)).toBe("2")
})

test("it should queue an event notified by a subscriber until the subscribers have run", () => {
  const Header = {
    create(entity) {
      entity.title = "hi"
    },
  }
  const store = createStore({ types: {}, autoCreateEntities: true })
  const renders = []

  store.subscribe(() => {
    if (!store.getType("Header")) store.setType("Header", Header)
    renders.push(store.getEntity("header")?.title ?? null)
  })
  store.notify("init")

  expect(renders).toStrictEqual([null, "hi"])
})

test("it should warn about a type that looks misspelled, and about an event nothing answers", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})

  const store = createStore({
    types: {
      TodoList: {
        todoAdd(entity, text) {
          entity.todos.push(text)
        },
      },
    },
    entities: {
      work: { type: "todoList", todos: [] },
      home: { type: "TodoList", todos: [] },
    },
  })
  store.notify("#home:todoAdd", "a")
  store.notify("#home:todoAd", "a")
  store.notify("#home:todoAd", "b")
  store.notify("todoList:todoAdd", "a")
  store.notify("nobodyListens")
  store.notify("#gone:todoAdd")

  expect(warn.mock.calls.map(([message]) => message)).toStrictEqual([
    '[store] Entity "work" has type "todoList", which is not declared: did you mean "TodoList"?',
    '[store] "todoAd" reached "home", whose type "TodoList" has no such handler.',
    '[store] "todoList:todoAdd" names a type that is not declared: did you mean "TodoList"?',
  ])
  warn.mockRestore()
})

test("it should keep an entity without a type, as plain data", () => {
  const store = createStore({
    types: { Counter: {} },
    entities: { settings: { volume: 1 } },
  })

  expect(store.getState().settings).toStrictEqual({ id: "settings", volume: 1 })
})

test("it should explain an entity touched after an await", async () => {
  const rejections = []
  const onRejection = (error) => rejections.push(error)
  process.on("unhandledRejection", onRejection)

  const store = createStore({
    types: {
      Profile: {
        async load(entity) {
          await Promise.resolve()
          entity.name = "Ada"
        },
      },
    },
    entities: { profile: { type: "Profile" } },
  })
  store.notify("#profile:load")
  await new Promise((resolve) => setTimeout(resolve))
  process.off("unhandledRejection", onRejection)

  expect(rejections).toHaveLength(1)
  expect(rejections[0].message).toMatch(
    /^Profile\.load accessed its entity after an async operation/,
  )
  expect(rejections[0].cause.message).toMatch(/revoked/)
})

test("it should explain a write to another entity in dev mode", () => {
  const types = {
    Thief: {
      steal(entity, _, api) {
        api.getEntity("victim").gold = 0
      },
    },
    Victim: {},
  }
  const entities = {
    thief: { type: "Thief" },
    victim: { type: "Victim", gold: 10 },
  }

  const store = createStore({ types, entities, devMode: true })
  expect(() => store.notify("#thief:steal")).toThrow(
    /^Thief\.steal wrote to an entity it was not given/,
  )

  expect(store.getEntity("victim").gold).toBe(10)

  store.setState(entities)
  expect(() => store.notify("#thief:steal")).toThrow(/not given/)
})

test("it should roll back an update whose handler throws, and keep working", () => {
  const store = createStore({
    types: {
      Counter: {
        increment(entity) {
          entity.value++
        },
        explode(entity) {
          entity.value = 100
          throw new Error("boom")
        },
      },
    },
    entities: { counter: { type: "Counter", value: 0 } },
  })

  expect(() => store.notify("#counter:explode")).toThrow("boom")
  expect(store.getEntity("counter").value).toBe(0)

  store.notify("#counter:increment")
  expect(store.getEntity("counter").value).toBe(1)
})
