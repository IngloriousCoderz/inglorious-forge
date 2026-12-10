/**
 * Carries concentrations (heat, a dye, food, a scent) along a current and spreads them
 * out, without creating or losing any of them: a finite-volume scheme where every face
 * between two cells passes an amount from one to the other, the current pushing it
 * downstream (upwind) and diffusion moving a share both ways. What leaves one cell is
 * exactly what enters its neighbour and nothing crosses the area's edges, so a field's
 * `total` only changes through what the caller adds or takes away.
 *
 * The current is two fields over the same grid, `u` along x and `v` along z, in world
 * units per step, such as `physics/fluid.js` moves.
 */

import { scratch } from "../data-structures/scratch.js"

const NOTHING = 0
const FIRST = 0
const NEXT = 1
const HALF = 0.5
const WHOLE = 1

/**
 * Works out how fast the current crosses each face between two cells, in cells per
 * step, and how much each cell would send downstream: once per step, shared by every
 * field carried that step. The arrays it returns are reused by the next call on a grid
 * of the same size, so use them before measuring again.
 * @param {ArrayLike<number>} u
 * @param {ArrayLike<number>} v
 * @param {{ columns: number, rows: number, cellSize: number, cells: number }} grid
 * @returns {{ grid: Object, across: Float64Array, up: Float64Array, outflow: Float64Array, faces: Float64Array }}
 *   The flow, for `transport`.
 */
export function measureFlow(u, v, grid) {
  const { columns, rows, cellSize, cells } = grid
  const half = HALF / cellSize
  const across = scratch("transport-across", cells) // the face with the cell on the right
  const up = scratch("transport-up", cells) // the face with the cell above
  const outflow = scratch("transport-outflow", cells)
  const faces = scratch("transport-faces", cells)

  outflow.fill(NOTHING)
  faces.fill(NOTHING)

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column

      if (column < columns - NEXT) {
        const speed = (u[index] + u[index + NEXT]) * half
        across[index] = speed
        if (speed > NOTHING) outflow[index] += speed
        else outflow[index + NEXT] -= speed
        faces[index]++
        faces[index + NEXT]++
      }

      if (row < rows - NEXT) {
        const above = index + columns
        const speed = (v[index] + v[above]) * half
        up[index] = speed
        if (speed > NOTHING) outflow[index] += speed
        else outflow[above] -= speed
        faces[index]++
        faces[above]++
      }
    }
  }

  return { grid, across, up, outflow, faces }
}

/**
 * Carries a concentration one step along the current and spreads it out. A cell never
 * gives away more than it holds: when its outflows add up to more than all of it, they
 * are scaled down, so nothing goes negative even where the current is faster than a
 * cell per step.
 * @param {Float64Array} field - The amount in each cell, changed in place.
 * @param {Object} flow - From `measureFlow`.
 * @param {number} diffusion - The share of a cell passed to each neighbour per step.
 */
export function transport(field, flow, diffusion) {
  const { grid, across, up, outflow, faces } = flow
  const { columns, rows, cells } = grid
  const share = scratch("transport-share", cells)
  const next = scratch("transport-next", cells)

  for (let index = 0; index < cells; index++) {
    const out = outflow[index] + faces[index] * diffusion
    share[index] = out > WHOLE ? field[index] / out : field[index]
  }

  // Summing per cell rather than per face never writes a cell twice.
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column
      let amount =
        field[index] -
        share[index] * (outflow[index] + faces[index] * diffusion)

      if (column > FIRST) {
        const speed = across[index - NEXT]
        amount += (downstream(speed) + diffusion) * share[index - NEXT]
      }
      if (column < columns - NEXT) {
        const speed = across[index]
        amount += (downstream(-speed) + diffusion) * share[index + NEXT]
      }
      if (row > FIRST) {
        const speed = up[index - columns]
        amount += (downstream(speed) + diffusion) * share[index - columns]
      }
      if (row < rows - NEXT) {
        const speed = up[index]
        amount += (downstream(-speed) + diffusion) * share[index + columns]
      }

      next[index] = amount
    }
  }

  field.set(next)
}

function downstream(speed) {
  return speed > NOTHING ? speed : NOTHING
}
