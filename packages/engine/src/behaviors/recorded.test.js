import { augmentType } from "@inglorious/store/types.js"
import { afterEach, describe, expect, test, vi } from "vitest"

import { recorded } from "./recorded.js"

vi.mock("@inglorious/utils/files.js", () => ({ saveJSON: vi.fn() }))

const { saveJSON } = await import("@inglorious/utils/files.js")

// A tiny deterministic simulation: a number pushed by the player, drifting each turn,
// and held still while `held`.
const simulation = {
  create(entity) {
    entity.sim = { turn: 0, x: entity.seed }
    entity.push = 0
  },
  reseed(entity) {
    entity.seed += 1
    entity.sim = { turn: 0, x: entity.seed }
  },
  tick(entity) {
    const { sim } = entity
    if (!entity.held) {
      sim.x = sim.x * 1.01 + entity.push
      sim.turn += 1
    }
    entity.push = 0
  },
}

const options = {
  turn: (entity) => entity.sim?.turn ?? null,
  state: (entity) => entity.sim,
  about: (entity) => ({ seed: entity.seed }),
  input: (entity) => (entity.push ? { push: entity.push } : null),
  useInput(entity, input) {
    entity.push = input?.push ?? 0
  },
  replayRun(entity, { seed }) {
    entity.seed = seed
    entity.sim = { turn: 0, x: seed }
  },
  startsRun: ["reseed"],
  format: "test",
}

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("recording", () => {
  test("it records each run with the player's inputs by turn", () => {
    const { type, entity, api } = build()
    play(type, entity, api, { 2: 3 })
    type.reseed(entity, null, api)
    play(type, entity, api, { 5: -1 })

    const session = save(type, entity, api)

    expect(session.format).toBe("test")
    expect(session.runs.map(({ about }) => about)).toEqual([
      { seed: 1 },
      { seed: 2 },
    ])
    expect(session.runs[0].inputs).toEqual({ 2: { push: 3 } })
    expect(session.runs[1].inputs).toEqual({ 5: { push: -1 } })
    expect(session.runs[0].ticks).toBe(10)
  })

  test("a tick the game holds still records nothing", () => {
    const { type, entity, api } = build()
    entity.held = true
    play(type, entity, api, { 2: 3 })

    expect(save(type, entity, api).runs).toEqual([])
  })
})

describe("replay", () => {
  test("it plays a session back, run after run, in place of the player", () => {
    const recording = build()
    play(recording.type, recording.entity, recording.api, { 2: 3 })
    recording.type.reseed(recording.entity, null, recording.api)
    play(recording.type, recording.entity, recording.api, { 5: -1 })
    const session = save(recording.type, recording.entity, recording.api)

    const { type, entity, api } = build("viewer")
    type.replayLoad(entity, session, api)
    expect(api.notify).toHaveBeenCalledWith("replayStart")
    expect(entity.replay).toEqual({ run: 1, runs: 2, diverged: 0 })

    play(type, entity, api, { 4: 100 }) // the viewer's pushes are ignored
    expect(entity.seed).toBe(2)
    play(type, entity, api, {})

    expect(entity.replay).toEqual({ run: 3, runs: 2, diverged: 0, over: true })
    const { turn } = entity.sim
    play(type, entity, api, {})
    expect(entity.sim.turn).toBe(turn) // held still once over
  })

  test("a run that ends differently is counted", () => {
    const recording = build()
    play(recording.type, recording.entity, recording.api, { 2: 3 })
    const session = save(recording.type, recording.entity, recording.api)
    session.runs[0].inputs = {}

    const { type, entity, api } = build("viewer")
    type.replayLoad(entity, session, api)
    play(type, entity, api, {})

    expect(entity.replay.diverged).toBe(1)
  })

  test("runs are not started while replaying, and recording resumes once stopped", () => {
    const recording = build()
    play(recording.type, recording.entity, recording.api, {})
    const session = save(recording.type, recording.entity, recording.api)

    const { type, entity, api } = build("viewer")
    type.replayLoad(entity, session, api)
    type.reseed(entity, null, api)
    expect(entity.seed).toBe(1)

    type.replayStop(entity, null, api)
    expect(entity.replay).toBe(null)
    type.reseed(entity, null, api)
    play(type, entity, api, { 1: 2 })
    const runs = save(type, entity, api).runs
    expect(runs.at(-1)).toMatchObject({
      about: { seed: 2 },
      inputs: { 1: { push: 2 } },
    })
  })

  test("it refuses what it cannot play", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const { type, entity, api } = build()

    type.replayLoad(entity, { format: "other", version: 1, runs: [] }, api)

    expect(entity.replay).toBe(null)
    expect(api.notify).not.toHaveBeenCalled()
  })
})

describe("storage", () => {
  test("with a storage key, the session is kept and carried on when the page opens again", () => {
    const storage = stubStorage()
    const first = build("sim", { storageKey: "test/session" })
    play(first.type, first.entity, first.api, { 2: 3 })
    first.type.reseed(first.entity, null, first.api) // a run starts: stored
    expect(JSON.parse(storage.get("test/session")).runs).toHaveLength(1)

    const { type, entity, api } = build("reopened", {
      storageKey: "test/session",
    })
    play(type, entity, api, {})

    const runs = save(type, entity, api).runs
    expect(runs.map(({ about }) => about.seed)).toEqual([1, 1])
    expect(runs[0].inputs).toEqual({ 2: { push: 3 } })
  })

  test("it is stored every few seconds while playing", () => {
    vi.useFakeTimers()
    const storage = stubStorage()
    const { type, entity, api } = build("sim", { storageKey: "test/session" })
    play(type, entity, api, {})
    const stored = () => JSON.parse(storage.get("test/session")).runs[0].ticks

    vi.advanceTimersByTime(1000)
    play(type, entity, api, {})
    expect(stored()).toBe(1) // the first tick's

    vi.advanceTimersByTime(5000)
    play(type, entity, api, {})
    expect(stored()).toBe(21)
  })

  test("the oldest runs are left out of a stored session too long to keep", () => {
    const storage = stubStorage()
    const { type, entity, api } = build("sim", { storageKey: "test/session" })
    const pushes = Object.fromEntries(
      Array.from({ length: 10 }, (_, tick) => [tick, "x".repeat(40_000)]),
    )
    for (let run = 0; run < 3; run++) {
      play(type, entity, api, pushes)
      type.reseed(entity, null, api)
    }

    const { runs } = JSON.parse(storage.get("test/session"))
    expect(runs.map(({ about }) => about.seed)).toEqual([2, 3])
    expect(save(type, entity, api).runs).toHaveLength(3) // all of them in a file
  })

  test("a replay is not stored, and a stored session it cannot play is ignored", () => {
    const storage = stubStorage()
    storage.set("test/session", JSON.stringify({ format: "other" }))
    const { type, entity, api } = build("sim", { storageKey: "test/session" })
    play(type, entity, api, {})
    const session = save(type, entity, api)
    expect(session.runs).toHaveLength(1)

    storage.clear()
    type.replayLoad(entity, session, api)
    play(type, entity, api, {})
    expect(storage.size).toBe(0)
  })
})

/** Local storage, as a map. */
function stubStorage() {
  const storage = new Map()
  vi.stubGlobal("localStorage", {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  })
  return storage
}

function build(id = "sim", extra = {}) {
  const type = augmentType([simulation, recorded({ ...options, ...extra })])
  const entity = { id, seed: 1 }
  const api = { notify: vi.fn() }
  type.create(entity, null, api)
  return { type, entity, api }
}

/** Ten ticks, with the player's pushes by tick. */
function play(type, entity, api, pushes) {
  for (let tick = 0; tick < 10; tick++) {
    entity.push = pushes[tick] ?? 0
    type.tick(entity, 1 / 30, api)
  }
}

function save(type, entity, api) {
  type.saveRecording(entity, null, api)
  return JSON.parse(JSON.stringify(saveJSON.mock.lastCall[1]))
}
