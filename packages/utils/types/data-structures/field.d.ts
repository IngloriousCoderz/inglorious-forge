/** Square cells laid over a flat area. */
export interface FieldGrid {
  columns: number
  rows: number
  cellSize: number
  cells: number
}

/** Lays square cells over an area: `columns` across its width, as many rows as fit its depth. */
export function createGrid(
  width: number,
  depth: number,
  columns: number,
): FieldGrid

/** A field over a grid, every cell starting at `value` (0). */
export function createField(
  grid: Pick<FieldGrid, "cells">,
  value?: number,
): Float64Array

/** The sum of every cell. */
export function total(field: ArrayLike<number>): number

/** A field's value at a point of the area, blended from the four nearest cell centres. */
export function sample(
  field: ArrayLike<number>,
  grid: Pick<FieldGrid, "columns" | "rows" | "cellSize">,
  x: number,
  z: number,
): number

/** A field's value at a point in cell units, where cell centres sit on whole numbers. */
export function sampleCells(
  field: ArrayLike<number>,
  grid: Pick<FieldGrid, "columns" | "rows">,
  column: number,
  row: number,
): number

/** Where a cell's centre lies in the area. */
export function cellCenter(
  grid: Pick<FieldGrid, "columns" | "cellSize">,
  index: number,
): [x: number, z: number]

/** The cells within a circle, weighted from 1 at the centre to 0 at the edge. */
export function cellsInCircle(
  grid: Pick<FieldGrid, "columns" | "rows" | "cellSize">,
  x: number,
  z: number,
  radius: number,
): { indices: Int32Array; weights: Float64Array }
