import { describe, expect, test } from "vitest"

import * as easing from "./easing.js"

const { flip, inOut, linear, smootherstep, smoothstep } = easing
const FAMILIES = [
  "Sine",
  "Quad",
  "Cubic",
  "Quart",
  "Quint",
  "Expo",
  "Circ",
  "Back",
  "Elastic",
  "Bounce",
]
const CURVES = [
  ...FAMILIES.flatMap((family) =>
    ["easeIn", "easeOut", "easeInOut"].map((kind) => `${kind}${family}`),
  ),
  "linear",
  "smoothstep",
  "smootherstep",
]
const SHARES = [0.1, 0.25, 0.4, 0.6, 0.75, 0.9]

describe.each(CURVES)("%s", (name) => {
  const ease = easing[name]

  test("it goes from 0 to 1", () => {
    expect(ease(0)).toBeCloseTo(0, 10)
    expect(ease(1)).toBeCloseTo(1, 10)
  })

  test("it clamps shares outside [0, 1]", () => {
    expect(ease(-1)).toBeCloseTo(0, 10)
    expect(ease(2)).toBeCloseTo(1, 10)
  })
})

describe.each(FAMILIES)("the %s family", (family) => {
  const easeIn = easing[`easeIn${family}`]
  const easeOut = easing[`easeOut${family}`]
  const easeInOut = easing[`easeInOut${family}`]

  test("its ease out is its ease in played backwards", () => {
    for (const t of SHARES) expect(easeOut(t)).toBeCloseTo(1 - easeIn(1 - t))
  })

  test("its ease in-out is halfway at half time, and symmetric", () => {
    expect(easeInOut(0.5)).toBeCloseTo(0.5)
    for (const t of SHARES) {
      expect(easeInOut(t)).toBeCloseTo(1 - easeInOut(1 - t))
    }
  })
})

test("powers ease in slower and slower", () => {
  const order = ["Sine", "Quad", "Cubic", "Quart", "Quint"]
  for (let i = 1; i < order.length; i++) {
    expect(easing[`easeIn${order[i]}`](0.5)).toBeLessThan(
      easing[`easeIn${order[i - 1]}`](0.5),
    )
  }
})

test("an ease in starts slower than a straight line, an ease out faster", () => {
  expect(easing.easeInCubic(0.25)).toBeLessThan(linear(0.25))
  expect(easing.easeOutCubic(0.25)).toBeGreaterThan(linear(0.25))
})

test("back pulls back below 0 before going, and overshoots 1 coming out", () => {
  expect(easing.easeInBack(0.2)).toBeLessThan(0)
  expect(easing.easeOutBack(0.8)).toBeGreaterThan(1)
})

test("elastic springs past 1 and back", () => {
  expect(Math.max(...SHARES.map(easing.easeOutElastic))).toBeGreaterThan(1)
})

test("bounce never goes past its ends", () => {
  for (let t = 0; t <= 1; t += 0.01) {
    expect(easing.easeOutBounce(t)).toBeGreaterThanOrEqual(0)
    expect(easing.easeOutBounce(t)).toBeLessThanOrEqual(1 + 1e-9)
  }
})

test("cubic matches its formula", () => {
  expect(easing.easeInOutCubic(0.25)).toBeCloseTo(4 * 0.25 ** 3)
  expect(easing.easeOutCubic(0.25)).toBeCloseTo(1 - 0.75 ** 3)
})

test("smootherstep sets off more softly than smoothstep", () => {
  expect(smootherstep(0.1)).toBeLessThan(smoothstep(0.1))
})

test("flip turns a curve of one's own into its other half", () => {
  const square = (t) => t * t
  expect(flip(square)(0.25)).toBeCloseTo(easing.easeOutQuad(0.25))
  expect(inOut(square)(0.25)).toBeCloseTo(easing.easeInOutQuad(0.25))
})
