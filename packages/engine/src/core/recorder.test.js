import { expect, test } from "vitest"

import { createRecorder, isSession } from "./recorder.js"

// A tiny deterministic simulation: a position pushed by inputs, drifting each turn.
const start = (seed) => ({ tick: 0, x: seed })

function step(state, input) {
  state.x = state.x * 1.01 + (input?.push ?? 0)
  state.tick += 1
}

function play(recorder, seed, pushes) {
  const state = start(seed)
  recorder.open({ seed })
  for (let turn = 0; turn < 10; turn++) {
    const input = pushes[turn]
    recorder.record(state.tick, input)
    step(state, input)
  }
  return state
}

test("it should record each run with how it started, its inputs and where it ended", () => {
  const recorder = createRecorder({ format: "test", build: "1.0.0" })
  const first = play(recorder, 1, { 2: { push: 3 } })
  recorder.close(first.tick, first)
  const second = play(recorder, 2, { 5: { push: -1 } })

  const session = recorder.session(second.tick, second)

  expect(session).toMatchObject({ format: "test", version: 1, build: "1.0.0" })
  expect(session.runs).toHaveLength(2)
  expect(session.runs[0]).toMatchObject({
    about: { seed: 1 },
    inputs: { 2: { push: 3 } },
    ticks: 10,
  })
  expect(Object.keys(session.runs[1].inputs)).toEqual(["5"])
  expect(isSession(JSON.parse(JSON.stringify(session)), "test")).toBe(true)
})

test("it should drop a run where no turn passed", () => {
  const recorder = createRecorder()
  recorder.open({ seed: 1 })
  recorder.close(0, start(1))

  expect(recorder.session(0, null).runs).toEqual([])
})

test("it should play a session back, run after run, and tell a diverged run", () => {
  const recorder = createRecorder()
  const first = play(recorder, 1, { 2: { push: 3 } })
  recorder.close(first.tick, first)
  const second = play(recorder, 2, {})
  const session = JSON.parse(
    JSON.stringify(recorder.session(second.tick, second)),
  )
  session.runs[1].inputs = { 0: { push: 1 } } // as if the game had changed

  const replayer = createRecorder()
  let run = replayer.load(session)
  const progress = []
  while (run) {
    const state = start(run.about.seed)
    while (state.tick < run.ticks) step(state, replayer.input(state.tick))
    progress.push(replayer.progress())
    run = replayer.finish(state)
  }

  expect(progress.map(({ run }) => run)).toEqual([1, 2])
  expect(replayer.progress()).toMatchObject({ runs: 2, diverged: 1 })
})

test("it should record nothing while playing back, and again once stopped", () => {
  const recorder = createRecorder()
  recorder.load({ runs: [{ about: {}, inputs: {}, ticks: 1 }] })
  play(recorder, 1, { 0: { push: 1 } })
  recorder.stop()

  expect(recorder.replayed()).toBe(null)
  expect(recorder.session(10, {}).runs).toEqual([])

  play(recorder, 1, {})
  expect(recorder.session(10, {}).runs).toHaveLength(1)
})

test("it should refuse what is not a session", () => {
  expect(isSession(null)).toBe(false)
  expect(isSession({ format: "recording", version: 1, runs: [] })).toBe(false)
  expect(
    isSession({
      format: "other",
      version: 1,
      runs: [{ inputs: {}, ticks: 1 }],
    }),
  ).toBe(false)
  expect(
    isSession({
      format: "recording",
      version: 1,
      runs: [{ inputs: {}, ticks: 1 }],
    }),
  ).toBe(true)
})

test("it should carry on a session saved earlier, its runs first", () => {
  const before = createRecorder({ format: "test" })
  const first = play(before, 1, { 2: { push: 3 } })
  const saved = before.session(first.tick, first)

  const recorder = createRecorder({ format: "test" })
  recorder.resume(saved)
  const second = play(recorder, 2, {})

  const { runs } = recorder.session(second.tick, second)
  expect(runs.map(({ about }) => about.seed)).toEqual([1, 2])
  expect(runs[0]).toEqual(saved.runs[0])
})
