import { expect, test } from "vitest"

import {
  cellCenter,
  cellsInCircle,
  createField,
  createGrid,
  sample,
  sampleCells,
  total,
} from "./field.js"

const grid = createGrid(100, 50, 10)

test("it should lay square cells over the area", () => {
  expect(grid).toEqual({ columns: 10, rows: 5, cellSize: 10, cells: 50 })
})

test("it should start every cell at the given value", () => {
  const field = createField(grid, 2)

  expect(field).toBeInstanceOf(Float64Array)
  expect(total(field)).toBe(100)
})

test("it should read a cell's own value at its centre", () => {
  const field = createField(grid).map((_, index) => index)

  for (let index = 0; index < grid.cells; index++) {
    const [x, z] = cellCenter(grid, index)
    expect(sample(field, grid, x, z)).toBeCloseTo(index)
  }
})

test("it should blend neighbouring cells in between", () => {
  const field = createField(grid)
  field[1] = 10
  field[10] = 20

  expect(sample(field, grid, 10, 5)).toBeCloseTo(5)
  expect(sample(field, grid, 7.5, 5)).toBeCloseTo(2.5)
  expect(sampleCells(field, grid, 0, 0.5)).toBeCloseTo(10)
})

test("it should read the edge cells beyond the outer centres", () => {
  const field = createField(grid, 3)

  expect(sample(field, grid, -20, -20)).toBe(3)
  expect(sample(field, grid, 120, 70)).toBe(3)
})

test("it should weigh the cells of a circle from its centre outwards", () => {
  const { indices, weights } = cellsInCircle(grid, 55, 25, 20)
  const centre = indices.indexOf(2 * 10 + 5)

  expect(indices.length).toBeGreaterThan(4)
  expect(Math.max(...weights)).toBe(weights[centre])
  expect(Math.min(...weights)).toBeGreaterThan(0)
})

test("it should cover the cell under a circle smaller than a cell", () => {
  const { indices, weights } = cellsInCircle(grid, 12, 3, 1)

  expect(Array.from(indices)).toEqual([1])
  expect(Array.from(weights)).toEqual([1])
})
