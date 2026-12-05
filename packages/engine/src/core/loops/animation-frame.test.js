import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { AnimationFrameLoop } from "./animation-frame.js"

const A_FRAME = 16
const A_MINUTE = 60_000

describe("an animation frame loop", () => {
  let frames

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
    frames = []
    vi.stubGlobal("window", {
      requestAnimationFrame: (callback) => frames.push(callback),
      cancelAnimationFrame: () => {},
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  test("it should measure its first frame from when it started", () => {
    const engine = { update: vi.fn() }
    const loop = new AnimationFrameLoop()

    vi.setSystemTime(A_MINUTE)
    loop.start(engine, A_FRAME)

    expect(engine.update).toHaveBeenCalledWith(0)
  })

  test("after skipping a gap, the next frame should not count the time away", () => {
    const engine = { update: vi.fn() }
    const loop = new AnimationFrameLoop()
    loop.start(engine, A_FRAME)

    vi.setSystemTime(A_MINUTE)
    loop.skipGap()
    vi.setSystemTime(A_MINUTE + A_FRAME)
    frames.at(-1)()
    loop.stop()

    expect(engine.update).toHaveBeenLastCalledWith(A_FRAME / 1000)
  })

  test("a frame after a long time in the background should cover at most a quarter of a second", () => {
    const engine = { update: vi.fn() }
    const loop = new AnimationFrameLoop()
    loop.start(engine, A_FRAME)

    vi.setSystemTime(A_MINUTE)
    frames.at(-1)()
    loop.stop()

    expect(engine.update).toHaveBeenLastCalledWith(0.25)
  })
})
