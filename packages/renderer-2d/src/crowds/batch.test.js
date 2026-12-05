import { expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { circle, drawBatched } from "./batch.js"

const TEAL = { fill: "teal" }
const CORAL = { fill: "coral", stroke: "white", lineWidth: 2 }

const cells = [
  { x: 1, color: TEAL },
  { x: 2, color: CORAL },
  { x: 3, color: TEAL },
]

test("it should make one path per style, not one per member", () => {
  const { calls, ctx } = createContext()

  drawBatched(ctx, cells, (cell) => cell.color, traceCell)

  expect(callsTo(calls, "beginPath")).toHaveLength(2)
  expect(callsTo(calls, "fill")).toHaveLength(2)
  expect(callsTo(calls, "arc")).toHaveLength(3)
})

test("it should draw the styles in the order it first met them, members in their own order", () => {
  const { calls, ctx } = createContext()

  drawBatched(ctx, cells, (cell) => cell.color, traceCell)

  const drawn = calls
    .filter(([name]) => name === "fillStyle" || name === "arc")
    .map(([name, value]) => (name === "arc" ? value : name))

  expect(drawn).toEqual(["fillStyle", 1, 3, "fillStyle", 2])
  expect(callsTo(calls, "fillStyle").map(([, color]) => color)).toEqual([
    "teal",
    "coral",
  ])
})

test("it should stroke only the styles that have a stroke, after their fill", () => {
  const { calls, ctx } = createContext()

  drawBatched(ctx, cells, (cell) => cell.color, traceCell)

  const ends = calls
    .filter(([name]) => name === "fill" || name === "stroke")
    .map(([name]) => name)
  expect(ends).toEqual(["fill", "fill", "stroke"])
  expect(callsTo(calls, "lineWidth")).toEqual([["lineWidth", 2]])
})

test("it should leave out a member whose style is null", () => {
  const { calls, ctx } = createContext()

  drawBatched(ctx, cells, (cell) => (cell.x === 2 ? null : TEAL), traceCell)

  expect(callsTo(calls, "arc").map(([, x]) => x)).toEqual([1, 3])
})

test("it should take a count for a crowd kept in a pool", () => {
  const { calls, ctx } = createContext()
  const x = new Float32Array([10, 20, 30])

  drawBatched(
    ctx,
    x.length,
    () => TEAL,
    (ctx, index) => circle(ctx, x[index], 0, 1),
  )

  expect(callsTo(calls, "arc").map(([, cx]) => cx)).toEqual([10, 20, 30])
})

test("it should multiply its alpha with the context's and put the context back", () => {
  const { calls, ctx } = createContext()
  ctx.globalAlpha = 0.5

  drawBatched(ctx, cells, () => ({ fill: "teal", alpha: 0.5 }), traceCell)

  expect(callsTo(calls, "globalAlpha").at(-1)).toEqual(["globalAlpha", 0.25])
  expect(ctx.globalAlpha).toBe(0.5)
})

test("it should start a new subpath for each circle", () => {
  const { calls, ctx } = createContext()

  circle(ctx, 5, 6, 2)

  expect(calls).toEqual([
    ["moveTo", 7, 6],
    ["arc", 5, 6, 2, 0, Math.PI * 2],
  ])
})

function traceCell(ctx, cell) {
  circle(ctx, cell.x, 0, 1)
}
