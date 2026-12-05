import {
  burst,
  createParticles,
} from "@inglorious/engine/behaviors/particles.js"
import {
  cellAt,
  createTextGrid,
  fillCells,
  putText,
  textGridLines,
} from "@inglorious/utils/data-structures/text-grid.js"
import { describe, expect, test } from "vitest"

import { callsTo, createContext } from "./test/canvas.js"
import { drawTextGrid, putParticles } from "./text-grid.js"

const LAYOUT = { cellWidth: 10, cellHeight: 20 }

describe("drawTextGrid", () => {
  test("it should centre each character in its cell, the grid standing on the origin", () => {
    const grid = createTextGrid(4, 2)
    putText(grid, 1, 0, "a b", { color: "lime" })
    const { calls, ctx } = createContext()

    drawTextGrid(ctx, grid, LAYOUT)

    // The grid's top is two rows above the origin, and row 0 is the top one.
    expect(callsTo(calls, "translate")).toStrictEqual([["translate", 0, -40]])
    expect(callsTo(calls, "fillText")).toStrictEqual([
      ["fillText", "a", 15, 10],
      ["fillText", "b", 35, 10],
    ])
  })

  test("it should merge a row's neighbouring backgrounds into one rectangle", () => {
    const grid = createTextGrid(5, 2)
    fillCells(grid, 0, 0, 3, 2, { background: "navy" })
    fillCells(grid, 3, 1, 1, 1, { background: "red" })
    const { calls, ctx } = createContext()

    drawTextGrid(ctx, grid, LAYOUT)

    expect(callsTo(calls, "fillRect")).toStrictEqual([
      ["fillRect", 0, 0, 30, 20],
      ["fillRect", 0, 20, 30, 20],
      ["fillRect", 30, 20, 10, 20],
    ])
  })

  test("it should set the fill only when the colour changes", () => {
    const grid = createTextGrid(4, 1)
    putText(grid, 0, 0, "aa", { color: "lime" })
    putText(grid, 2, 0, "bb", { color: "red" })
    const { calls, ctx } = createContext()

    drawTextGrid(ctx, grid, LAYOUT)

    expect(callsTo(calls, "fillStyle")).toStrictEqual([
      ["fillStyle", "lime"],
      ["fillStyle", "red"],
    ])
  })

  test("it should move the grid by whole pixels", () => {
    const grid = createTextGrid(1, 1)
    putText(grid, 0, 0, "a")
    const { calls, ctx } = createContext()

    drawTextGrid(ctx, grid, { ...LAYOUT, x: 2.4, y: -1.6 })

    expect(callsTo(calls, "translate")).toStrictEqual([["translate", 2, -22]])
  })

  test("it should size a monospace font to the cell unless given one", () => {
    const grid = createTextGrid(1, 1)
    const fonts = (layout) => {
      const { calls, ctx } = createContext()
      drawTextGrid(ctx, grid, layout)
      return callsTo(calls, "font")
    }

    // The test context's letters are half as wide as tall: 20px is 10 wide.
    expect(fonts(LAYOUT).at(-1)[1]).toMatch(/^20px ui-monospace/)
    expect(fonts({ cellWidth: 10, cellHeight: 12 }).at(-1)[1]).toMatch(
      /^12px ui-monospace/,
    )
    expect(fonts({ ...LAYOUT, font: "18px Menlo" })).toStrictEqual([
      ["font", "18px Menlo"],
    ])
  })
})

describe("putParticles", () => {
  test("it should put each particle in the cell it is over, in its colour", () => {
    const grid = createTextGrid(5, 3)
    const sparks = createParticles()
    // 25 pixels right, 45 up: the third column, the top row of three.
    burst(sparks, { position: [25, 0, 45], tint: "gold" })

    putParticles(grid, sparks, LAYOUT)

    expect(textGridLines(grid)).toStrictEqual(["  #  ", "     ", "     "])
    expect(cellAt(grid, 2, 0).color).toBe("gold")
  })

  test("it should step through the glyphs as a particle ages", () => {
    const grid = createTextGrid(3, 1)
    const sparks = createParticles()
    burst(sparks, { count: 3, position: [15, 0, 5], lifetime: [1, 1] })
    sparks.particles.x[0] = 5
    sparks.particles.x[2] = 25
    sparks.particles.age[1] = 0.5
    sparks.particles.age[2] = 0.99

    putParticles(grid, sparks, LAYOUT, "abc")

    expect(textGridLines(grid)).toStrictEqual(["abc"])
  })

  test("it should leave out particles outside the grid", () => {
    const grid = createTextGrid(2, 2)
    const sparks = createParticles()
    burst(sparks, { position: [-5, 0, 5] })
    burst(sparks, { position: [5, 0, 45] })

    putParticles(grid, sparks, LAYOUT)

    expect(textGridLines(grid)).toStrictEqual(["  ", "  "])
  })
})
