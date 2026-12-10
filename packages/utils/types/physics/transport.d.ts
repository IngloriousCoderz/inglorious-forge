import type { FieldGrid } from "../data-structures/field"

/** How a current crosses each face between cells, measured once per step. */
export interface Flow {
  grid: FieldGrid
  across: Float64Array
  up: Float64Array
  outflow: Float64Array
  faces: Float64Array
}

/** Measures the current once per step; its arrays are reused by the next call on a grid of the same size. */
export function measureFlow(
  u: ArrayLike<number>,
  v: ArrayLike<number>,
  grid: FieldGrid,
): Flow

/** Carries a concentration one step along the flow and spreads it, keeping its total. */
export function transport(
  field: Float64Array,
  flow: Flow,
  diffusion: number,
): void
