import { describe, expect, test } from "vitest"

import { cappedDt } from "./max-dt.js"

describe("a frame's time", () => {
  test("it should pass an ordinary frame on as seconds", () => {
    expect(cappedDt(16)).toBe(0.016)
  })

  test("a frame back from a backgrounded tab should cover at most a quarter of a second", () => {
    expect(cappedDt(60_000, 16)).toBe(0.25)
  })

  test("a loop slower than four times a second should still cover a whole interval", () => {
    expect(cappedDt(60_000, 500)).toBe(0.5)
  })
})
