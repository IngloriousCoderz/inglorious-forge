import { describe, expect, test } from "vitest"

import { durationOf, phaseAt } from "./timeline.js"

const SCRIPT = { closeIn: 1, look: 0.5, pullBack: 2 }

describe("a timeline", () => {
  test("it lasts as long as its phases together", () => {
    expect(durationOf(SCRIPT)).toBe(3.5)
  })

  test("it starts at the beginning of its first phase", () => {
    expect(phaseAt(SCRIPT, 0)).toEqual({
      name: "closeIn",
      progress: 0,
      isDone: false,
    })
  })

  test("it tells how far into a phase it is", () => {
    expect(phaseAt(SCRIPT, 0.25).progress).toBeCloseTo(0.25)
    expect(phaseAt(SCRIPT, 2.5)).toEqual({
      name: "pullBack",
      progress: 0.5,
      isDone: false,
    })
  })

  test("a phase ends where the next begins", () => {
    expect(phaseAt(SCRIPT, 1)).toEqual({
      name: "look",
      progress: 0,
      isDone: false,
    })
  })

  test("past the end it stays on the last phase, finished", () => {
    expect(phaseAt(SCRIPT, 10)).toEqual({
      name: "pullBack",
      progress: 1,
      isDone: true,
    })
  })

  test("a phase of no time is skipped", () => {
    expect(phaseAt({ wait: 0, act: 1 }, 0).name).toBe("act")
  })
})
