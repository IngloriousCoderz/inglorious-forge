export interface Discs {
  x: Float64Array
  z: Float64Array
  count: number
}

export interface SeparateDiscsOptions {
  /** Every disc's radius, or each one's. */
  radius: number | ((disc: number) => number)
  /** The largest radius, needed if `radius` is a function. */
  largest?: number
  width: number
  depth: number
  /** Discs that are not there. */
  skip?: (disc: number) => boolean
  /** Arrays this adds to how far each disc was pushed. */
  moved?: { dx: Float64Array; dz: Float64Array }
}

/** Pushes apart every two overlapping discs, each by half the overlap, kept inside the area. */
export function separateDiscs(discs: Discs, options: SeparateDiscsOptions): void
