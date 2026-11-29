/**
 * A continuous quantity over a flat area (heat, a current, a concentration, a scent)
 * stored per square cell and read back anywhere by bilinear interpolation between
 * cell centres.
 *
 * Where a board holds discrete things in cells, a field holds a number that varies
 * smoothly across the area: positions are in world units, not cells. Values live in a
 * `Float64Array`, so a field is cheap to copy and to loop over. Cells are row-major,
 * as on a board: `index = row * columns + column`, with columns along x and rows
 * along the other axis, z in the engine's top-down convention, growing with it.
 */

import { getIndex } from "./board.js"

const HALF = 0.5
const FIRST = 0
const NEXT = 1
const MIN_ROWS = 1
const FULL_WEIGHT = 1
const NOTHING = 0

/**
 * Lays square cells over an area: `columns` across its width, as many rows as fit
 * its depth.
 * @param {number} width - The area's extent along x.
 * @param {number} depth - The area's extent along z.
 * @param {number} columns - How many cells across.
 * @returns {{ columns: number, rows: number, cellSize: number, cells: number }} The grid.
 */
export function createGrid(width, depth, columns) {
  const cellSize = width / columns
  const rows = Math.max(MIN_ROWS, Math.round(depth / cellSize))
  return { columns, rows, cellSize, cells: columns * rows }
}

/**
 * A field over a grid, every cell starting at `value`.
 * @param {{ cells: number }} grid
 * @param {number} [value=0]
 * @returns {Float64Array}
 */
export function createField(grid, value = NOTHING) {
  return new Float64Array(grid.cells).fill(value)
}

/**
 * The sum of every cell, such as how much of a substance there is in all.
 * @param {ArrayLike<number>} field
 * @returns {number}
 */
export function total(field) {
  let sum = NOTHING
  for (let index = FIRST; index < field.length; index++) sum += field[index]
  return sum
}

/**
 * A field's value at a point of the area, blended from the four nearest cell centres.
 * Points beyond the outer centres read the edge cells.
 * @param {ArrayLike<number>} field
 * @param {{ columns: number, rows: number, cellSize: number }} grid
 * @param {number} x
 * @param {number} z
 * @returns {number}
 */
export function sample(field, grid, x, z) {
  return sampleCells(
    field,
    grid,
    x / grid.cellSize - HALF,
    z / grid.cellSize - HALF,
  )
}

/**
 * A field's value at a point given in cell units, where cell centres sit on whole
 * numbers: what a solver stepping cell by cell needs.
 * @param {ArrayLike<number>} field
 * @param {{ columns: number, rows: number }} grid
 * @param {number} column
 * @param {number} row
 * @returns {number}
 */
export function sampleCells(field, { columns, rows }, column, row) {
  const fx = clamp(column, FIRST, columns - NEXT)
  const fz = clamp(row, FIRST, rows - NEXT)
  const c0 = Math.floor(fx)
  const r0 = Math.floor(fz)
  const c1 = Math.min(c0 + NEXT, columns - NEXT)
  const r1 = Math.min(r0 + NEXT, rows - NEXT)
  const tx = fx - c0
  const tz = fz - r0

  const near =
    field[getIndex(r0, c0, columns)] * (FULL_WEIGHT - tx) +
    field[getIndex(r0, c1, columns)] * tx
  const far =
    field[getIndex(r1, c0, columns)] * (FULL_WEIGHT - tx) +
    field[getIndex(r1, c1, columns)] * tx
  return near * (FULL_WEIGHT - tz) + far * tz
}

/**
 * Where a cell's centre lies in the area.
 * @param {{ columns: number, cellSize: number }} grid
 * @param {number} index
 * @returns {[x: number, z: number]}
 */
export function cellCenter({ columns, cellSize }, index) {
  const column = index % columns
  const row = (index - column) / columns
  return [(column + HALF) * cellSize, (row + HALF) * cellSize]
}

/**
 * The cells whose centre lies within a circle, each weighted by a linear falloff
 * from 1 at the centre to 0 at the edge: where a brush, a heat source or an
 * explosion acts. A circle smaller than a cell covers the one cell under its centre.
 * @param {{ columns: number, rows: number, cellSize: number }} grid
 * @param {number} x
 * @param {number} z
 * @param {number} radius
 * @returns {{ indices: Int32Array, weights: Float64Array }}
 */
export function cellsInCircle(grid, x, z, radius) {
  const { columns, rows, cellSize } = grid
  const indices = []
  const weights = []

  const fromColumn = Math.max(FIRST, Math.floor((x - radius) / cellSize))
  const toColumn = Math.min(columns - NEXT, Math.floor((x + radius) / cellSize))
  const fromRow = Math.max(FIRST, Math.floor((z - radius) / cellSize))
  const toRow = Math.min(rows - NEXT, Math.floor((z + radius) / cellSize))

  for (let row = fromRow; row <= toRow; row++) {
    for (let column = fromColumn; column <= toColumn; column++) {
      const distance = Math.hypot(
        (column + HALF) * cellSize - x,
        (row + HALF) * cellSize - z,
      )
      if (distance < radius) {
        indices.push(getIndex(row, column, columns))
        weights.push(FULL_WEIGHT - distance / radius)
      }
    }
  }

  if (!indices.length) {
    const column = clamp(Math.floor(x / cellSize), FIRST, columns - NEXT)
    const row = clamp(Math.floor(z / cellSize), FIRST, rows - NEXT)
    indices.push(getIndex(row, column, columns))
    weights.push(FULL_WEIGHT)
  }

  return {
    indices: Int32Array.from(indices),
    weights: Float64Array.from(weights),
  }
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value
}
