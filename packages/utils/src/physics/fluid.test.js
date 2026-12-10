import { describe, expect, test } from "vitest"

import {
  cellCenter,
  createField,
  createGrid,
} from "../data-structures/field.js"
import { divergence, pushCurrent, stepCurrent } from "./fluid.js"

const WIDTH = 800
const DEPTH = 600
const COLUMNS = 40
const OPTIONS = { damping: 0.01, viscosity: 0.05, maxSpeed: 10 }

function still() {
  const grid = createGrid(WIDTH, DEPTH, COLUMNS)
  return { grid, u: createField(grid), v: createField(grid) }
}

function fastest({ u, v }) {
  let max = 0
  for (let index = 0; index < u.length; index++) {
    max = Math.max(max, Math.hypot(u[index], v[index]))
  }
  return max
}

function meanDivergence({ u, v, grid }) {
  const out = divergence(u, v, grid, createField(grid))
  return out.reduce((sum, value) => sum + Math.abs(value), 0) / out.length
}

describe("stepCurrent", () => {
  test("it should turn a push into swirls that do not pile water up", () => {
    const current = still()
    pushCurrent(current.u, current.v, current.grid, {
      x: 400,
      z: 300,
      dx: 3,
      dz: 0,
      radius: 60,
    })
    const pushed = meanDivergence(current)

    for (let step = 0; step < 10; step++) {
      stepCurrent(current.u, current.v, current.grid, OPTIONS)
    }

    expect(meanDivergence(current)).toBeLessThan(pushed * 0.2)
    expect(Math.max(...current.v.map(Math.abs))).toBeGreaterThan(0.1)
  })

  test("it should let a push fade away", () => {
    const current = still()
    pushCurrent(current.u, current.v, current.grid, {
      x: 400,
      z: 300,
      dx: 3,
      dz: 0,
      radius: 60,
    })
    const start = fastest(current)

    for (let step = 0; step < 300; step++) {
      stepCurrent(current.u, current.v, current.grid, OPTIONS)
    }

    expect(fastest(current)).toBeLessThan(start * 0.1)
  })

  test("it should never flow through the edges nor exceed its top speed", () => {
    const current = still()
    const { u, v, grid } = current
    pushCurrent(u, v, grid, { x: 30, z: 30, dx: -20, dz: -20, radius: 100 })

    for (let step = 0; step < 50; step++) stepCurrent(u, v, grid, OPTIONS)

    const { columns, rows } = grid
    for (let row = 0; row < rows; row++) {
      expect(u[row * columns]).toBe(0)
      expect(u[row * columns + columns - 1]).toBe(0)
    }
    for (let column = 0; column < columns; column++) {
      expect(v[column]).toBe(0)
      expect(v[(rows - 1) * columns + column]).toBe(0)
    }
    expect(fastest(current)).toBeLessThanOrEqual(OPTIONS.maxSpeed + 1e-9)
  })

  test("it should settle on the background current", () => {
    const current = still()
    const { u, v, grid } = current
    const backgroundU = createField(grid)
    const backgroundV = createField(grid)
    for (let index = 0; index < grid.cells; index++) {
      const [x, z] = cellCenter(grid, index)
      backgroundU[index] =
        Math.sin((Math.PI * x) / WIDTH) * Math.cos((Math.PI * z) / DEPTH)
      backgroundV[index] =
        -Math.cos((Math.PI * x) / WIDTH) * Math.sin((Math.PI * z) / DEPTH)
    }
    const options = { ...OPTIONS, backgroundU, backgroundV }

    for (let step = 0; step < 1000; step++) stepCurrent(u, v, grid, options)

    expect(fastest(current)).toBeGreaterThan(0.3)
    expect(fastest(current)).toBeLessThanOrEqual(1.5)
  })

  test("it should do the same thing every time", () => {
    const first = still()
    const second = still()
    const push = { x: 200, z: 400, dx: 5, dz: 2, radius: 80 }
    pushCurrent(first.u, first.v, first.grid, push)
    pushCurrent(second.u, second.v, second.grid, push)

    for (let step = 0; step < 30; step++) {
      stepCurrent(first.u, first.v, first.grid, OPTIONS)
      stepCurrent(second.u, second.v, second.grid, OPTIONS)
    }

    expect(Array.from(first.u)).toStrictEqual(Array.from(second.u))
  })
})
