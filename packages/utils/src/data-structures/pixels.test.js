import { expect, test } from "vitest"

import { pixelRuns } from "./pixels.js"

const PALETTE = { A: "teal", B: "coral" }

test("it should merge neighbouring pixels of one colour into runs", () => {
  expect(pixelRuns(["AAB", ".A."], PALETTE)).toStrictEqual({
    width: 3,
    height: 2,
    runs: [
      { x: 0, y: 0, length: 2, color: "teal" },
      { x: 2, y: 0, length: 1, color: "coral" },
      { x: 1, y: 1, length: 1, color: "teal" },
    ],
  })
})

test("it should break a run at a transparent pixel", () => {
  expect(pixelRuns(["A A.A"], PALETTE).runs).toStrictEqual([
    { x: 0, y: 0, length: 1, color: "teal" },
    { x: 2, y: 0, length: 1, color: "teal" },
    { x: 4, y: 0, length: 1, color: "teal" },
  ])
})

test("it should merge different keys that share a colour", () => {
  expect(pixelRuns(["AE"], { A: "teal", E: "teal" }).runs).toStrictEqual([
    { x: 0, y: 0, length: 2, color: "teal" },
  ])
})

test("it should treat a key mapped to null as transparent", () => {
  expect(pixelRuns(["ABA"], { ...PALETTE, B: null }).runs).toStrictEqual([
    { x: 0, y: 0, length: 1, color: "teal" },
    { x: 2, y: 0, length: 1, color: "teal" },
  ])
})

test("it should be as wide as its longest row", () => {
  const { width, height } = pixelRuns(["A", "AAAA", ""], PALETTE)

  expect([width, height]).toStrictEqual([4, 3])
})

test("it should count a character outside the basic plane as one pixel", () => {
  expect(pixelRuns(["🟥A"], { "🟥": "red", A: "teal" })).toStrictEqual({
    width: 2,
    height: 1,
    runs: [
      { x: 0, y: 0, length: 1, color: "red" },
      { x: 1, y: 0, length: 1, color: "teal" },
    ],
  })
})

test("it should name a character missing from the palette and where it is", () => {
  expect(() => pixelRuns(["AA", "AX"], PALETTE)).toThrow(
    "Pixel 'X' at row 1, column 1 (from 0) is not in the palette (A, B)",
  )
})

test("it should not take a key from the palette's prototype", () => {
  expect(() => pixelRuns(["t"], Object.create({ t: "teal" }))).toThrow(
    "not in the palette",
  )
})
