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

function build(id = "sim") {
  const type = augmentType([simulation, recorded(options)])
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
