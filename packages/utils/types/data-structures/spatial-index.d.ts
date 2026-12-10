/** Points on a flat area sorted into square buckets, to find those near a point. */
export interface SpatialIndex {
  columns: number
  rows: number
  bucketSize: number
  count: number
  start: Int32Array
  fill: Int32Array
  bucketOf: Int32Array
  x: Float64Array
  z: Float64Array
  label: Int32Array
}

/** An empty index, to fill with `indexPoints` and build again whenever the points move. */
export function createSpatialIndex(): SpatialIndex

/** Builds the index from the first `count` points, over `width` by `depth` cut into buckets of `bucketSize`. */
export function indexPoints(
  index: SpatialIndex,
  x: ArrayLike<number>,
  z: ArrayLike<number>,
  count: number,
  width: number,
  depth: number,
  bucketSize: number,
): SpatialIndex

/** How many indexed points lie within `radius` of a point, counting up to `limit`. */
export function countNear(
  index: SpatialIndex,
  x: number,
  z: number,
  radius: number,
  limit?: number,
): number

/** The first indexed point within `radius` for which `accept` says yes, by its place; -1 if none. */
export function findNear(
  index: SpatialIndex,
  x: number,
  z: number,
  radius: number,
  accept?: (point: number) => boolean,
): number

/** Calls `visit` for every indexed point within `radius` of a point, by its place, in a fixed order. */
export function forEachNear(
  index: SpatialIndex,
  x: number,
  z: number,
  radius: number,
  visit: (point: number) => void,
): void
