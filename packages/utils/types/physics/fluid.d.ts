import type { FieldGrid } from "../data-structures/field"

export interface CurrentOptions {
  /** The share of the current lost each step (0). */
  damping?: number
  /** The share of each cell passed to each neighbour each step (0); keep it under 0.25. */
  viscosity?: number
  /** In world units per step (no cap). */
  maxSpeed?: number
  /** Projection sweeps per step (20). */
  pressureIterations?: number
  /** The current it settles on, along x; at rest if left out. */
  backgroundU?: ArrayLike<number>
  /** The current it settles on, along z. */
  backgroundV?: ArrayLike<number>
}

export interface CurrentPush {
  x: number
  z: number
  dx: number
  dz: number
  radius: number
}

/** Moves the current on by one step, after Stam's "Stable Fluids"; `u` and `v` change in place. */
export function stepCurrent(
  u: Float64Array,
  v: Float64Array,
  grid: FieldGrid,
  options?: CurrentOptions,
): void

/** Adds a push to the current over a circle, strongest at its centre. */
export function pushCurrent(
  u: Float64Array,
  v: Float64Array,
  grid: Pick<FieldGrid, "columns" | "rows" | "cellSize">,
  push: CurrentPush,
): void

/** How much the current compresses or spreads at each cell, in cell units, into `out`. */
export function divergence(
  u: ArrayLike<number>,
  v: ArrayLike<number>,
  grid: Pick<FieldGrid, "columns" | "rows">,
  out: Float64Array,
): Float64Array
