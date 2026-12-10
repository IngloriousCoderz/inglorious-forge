/**
 * A current of water or air over a flat area, after Jos Stam's "Stable Fluids"
 * (SIGGRAPH 1999, https://pages.cs.wisc.edu/~chaol/data/cs777/stam-stable_fluids.pdf):
 * a velocity held as two fields on a grid, `u` along x and `v` along z (see
 * `data-structures/field.js`), moved on one step at a time. Not a faithful fluid, just a
 * current that moves plausibly: a push turns into swirls that fade, it never flows
 * through the area's edges, and with the same input it always does the same thing.
 *
 * Speeds are in world units per step.
 */

import { cellsInCircle, sampleCells } from "../data-structures/field.js"
import { scratch } from "../data-structures/scratch.js"

const NOTHING = 0
const FIRST = 0
const HALF = 0.5
const NEIGHBOURS = 4
const COLOURS = 2
const FIRST_INNER = 1
const NEXT = 1
const STEP = 1
const SKIP_ONE = 2
const WHOLE = 1

const DEFAULT_DAMPING = 0
const DEFAULT_VISCOSITY = 0
const DEFAULT_MAX_SPEED = Infinity
// Enough for a push to turn into swirls without piling water up visibly.
const DEFAULT_PRESSURE_ITERATIONS = 20

/**
 * Moves the current on by one step: push towards the background current, spread
 * (viscosity), carry itself along (semi-Lagrangian), remove what would compress the
 * water (projection), then fade and cap the speed. Both fields change in place.
 *
 * Without a background the current settles at rest; with one (two fields over the same
 * grid, such as a few large swirls or the rings rising from hot spots) it settles on
 * it, since it moves towards it by the same share it fades by.
 *
 * @param {Float64Array} u - The current along x, changed in place.
 * @param {Float64Array} v - The current along z, changed in place.
 * @param {{ columns: number, rows: number, cellSize: number, cells: number }} grid
 * @param {Object} [options]
 * @param {number} [options.damping=0] - The share of the current lost each step.
 * @param {number} [options.viscosity=0] - The share of each cell passed to each
 *   neighbour each step; keep it under 0.25.
 * @param {number} [options.maxSpeed=Infinity] - In world units per step. Under a cell
 *   per step keeps whatever it carries from jumping cells.
 * @param {number} [options.pressureIterations=20] - More swirls truer, at a cost.
 * @param {Float64Array} [options.backgroundU] - The current it settles on, along x.
 * @param {Float64Array} [options.backgroundV] - The current it settles on, along z.
 */
export function stepCurrent(u, v, grid, options = {}) {
  const {
    damping = DEFAULT_DAMPING,
    viscosity = DEFAULT_VISCOSITY,
    maxSpeed = DEFAULT_MAX_SPEED,
    pressureIterations = DEFAULT_PRESSURE_ITERATIONS,
    backgroundU,
    backgroundV,
  } = options

  if (backgroundU && backgroundV) {
    pushTowards(u, v, backgroundU, backgroundV, damping)
  }
  diffuse(u, grid, viscosity)
  diffuse(v, grid, viscosity)
  selfAdvect(u, v, grid)
  project(u, v, grid, pressureIterations)
  fadeAndCap(u, v, damping, maxSpeed)
  closeEdges(u, v, grid)
}

/**
 * Adds a push to the current over a circle, strongest at its centre and fading to its
 * rim: a paddle, a gust, a stroke of a brush.
 * @param {Float64Array} u
 * @param {Float64Array} v
 * @param {{ columns: number, rows: number, cellSize: number }} grid
 * @param {{ x: number, z: number, dx: number, dz: number, radius: number }} push - Where,
 *   how hard along each axis at the centre (world units per step), and how far.
 */
export function pushCurrent(u, v, grid, { x, z, dx, dz, radius }) {
  const { indices, weights } = cellsInCircle(grid, x, z, radius)
  for (let cell = 0; cell < indices.length; cell++) {
    u[indices[cell]] += dx * weights[cell]
    v[indices[cell]] += dz * weights[cell]
  }
}

/**
 * How much the current compresses (negative) or spreads (positive) at each cell, in
 * cell units: near 0 everywhere once `stepCurrent` has run.
 * @param {ArrayLike<number>} u
 * @param {ArrayLike<number>} v
 * @param {{ columns: number, rows: number }} grid
 * @param {Float64Array} out - One value per cell, overwritten.
 * @returns {Float64Array} `out`.
 */
export function divergence(u, v, { columns, rows }, out) {
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const left = column > FIRST ? u[index - NEXT] : -u[index]
      const right = column < columns - NEXT ? u[index + NEXT] : -u[index]
      const below = row > FIRST ? v[index - columns] : -v[index]
      const above = row < rows - NEXT ? v[index + columns] : -v[index]
      out[index] = HALF * (right - left + above - below)
    }
  }
  return out
}

function pushTowards(u, v, backgroundU, backgroundV, damping) {
  for (let index = 0; index < u.length; index++) {
    u[index] += damping * backgroundU[index]
    v[index] += damping * backgroundV[index]
  }
}

function diffuse(field, { columns, rows, cells }, rate) {
  if (!rate) return
  const before = scratch("fluid-diffuse", cells)
  before.set(field)

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const value = before[index]
      let change = NOTHING
      if (column > FIRST) change += before[index - NEXT] - value
      if (column < columns - NEXT) change += before[index + NEXT] - value
      if (row > FIRST) change += before[index - columns] - value
      if (row < rows - NEXT) change += before[index + columns] - value
      field[index] = value + rate * change
    }
  }
}

function selfAdvect(u, v, grid) {
  const { columns, rows, cellSize, cells } = grid
  const toCells = WHOLE / cellSize
  const u0 = scratch("fluid-advect-u", cells)
  const v0 = scratch("fluid-advect-v", cells)
  u0.set(u)
  v0.set(v)

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const fromColumn = column - u0[index] * toCells
      const fromRow = row - v0[index] * toCells
      u[index] = sampleCells(u0, grid, fromColumn, fromRow)
      v[index] = sampleCells(v0, grid, fromColumn, fromRow)
    }
  }
}

/**
 * Takes away the part of the current that piles water up or drains it, which is what
 * turns a push into swirls. Gauss-Seidel in a fixed order, so it stays deterministic.
 */
function project(u, v, grid, iterations) {
  const { columns, rows, cells } = grid
  const div = divergence(u, v, grid, scratch("fluid-divergence", cells))
  const pressure = scratch("fluid-pressure", cells)
  pressure.fill(NOTHING)

  // Red-black: cells of one colour only have neighbours of the other, so each half
  // sweep reads nothing it writes, and converges as fast as plain Gauss-Seidel.
  for (let iteration = 0; iteration < iterations; iteration++) {
    for (let colour = 0; colour < COLOURS; colour++) {
      for (let row = FIRST_INNER; row < rows - NEXT; row++) {
        const first = FIRST_INNER + ((row + NEXT + colour) % COLOURS)
        for (let column = first; column < columns - NEXT; column += SKIP_ONE) {
          const index = row * columns + column
          pressure[index] =
            (pressure[index - NEXT] +
              pressure[index + NEXT] +
              pressure[index - columns] +
              pressure[index + columns] -
              div[index]) /
            NEIGHBOURS
        }
      }
      relaxBorder(pressure, div, columns, rows, colour)
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      const here = pressure[index]
      const left = column > FIRST ? pressure[index - NEXT] : here
      const right = column < columns - NEXT ? pressure[index + NEXT] : here
      const below = row > FIRST ? pressure[index - columns] : here
      const above = row < rows - NEXT ? pressure[index + columns] : here
      u[index] -= HALF * (right - left)
      v[index] -= HALF * (above - below)
    }
  }
}

/** The border cells of one colour, each from the neighbours it has. */
function relaxBorder(pressure, div, columns, rows, colour) {
  const last = rows - NEXT
  for (let row = 0; row < rows; row++) {
    const step =
      row === FIRST || row === last ? STEP : Math.max(STEP, columns - NEXT)
    for (let column = 0; column < columns; column += step) {
      if ((row + column) % COLOURS === colour) {
        relaxCell(pressure, div, columns, rows, row, column)
      }
    }
  }
}

function relaxCell(pressure, div, columns, rows, row, column) {
  const index = row * columns + column
  let sum = -div[index]
  let neighbours = 0
  if (column > FIRST) {
    sum += pressure[index - NEXT]
    neighbours++
  }
  if (column < columns - NEXT) {
    sum += pressure[index + NEXT]
    neighbours++
  }
  if (row > FIRST) {
    sum += pressure[index - columns]
    neighbours++
  }
  if (row < rows - NEXT) {
    sum += pressure[index + columns]
    neighbours++
  }
  pressure[index] = sum / neighbours
}

function fadeAndCap(u, v, damping, maxSpeed) {
  const keep = WHOLE - damping
  const limit = maxSpeed * maxSpeed
  for (let index = 0; index < u.length; index++) {
    const x = u[index] * keep
    const z = v[index] * keep
    const squared = x * x + z * z
    const scale = squared > limit ? maxSpeed / Math.sqrt(squared) : WHOLE
    u[index] = x * scale
    v[index] = z * scale
  }
}

/** Nothing flows through the area's edges. */
function closeEdges(u, v, { columns, rows }) {
  for (let row = 0; row < rows; row++) {
    u[row * columns] = NOTHING
    u[row * columns + columns - NEXT] = NOTHING
  }
  for (let column = 0; column < columns; column++) {
    v[column] = NOTHING
    v[(rows - NEXT) * columns + column] = NOTHING
  }
}
