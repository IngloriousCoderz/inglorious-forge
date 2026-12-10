/**
 * Solid discs on a flat area, such as cells, coins or a crowd seen from above, kept from
 * overlapping. A position-based correction rather than a collision response: no
 * velocities, bounces nor masses, just overlaps undone a little each step, which is
 * what many bodies pressing on each other need to settle without jitter.
 */

import {
  createSpatialIndex,
  forEachNear,
  indexPoints,
} from "../data-structures/spatial-index.js"

const NOTHING = 0
const HALF = 2
const BOTH = 2
const APART_X = 1
const APART_Z = 0

// Rebuilt by every call: not state, just buffers kept from one call to the next.
const index = createSpatialIndex()

/**
 * Pushes apart every two discs closer than the sum of their radii, each by half the
 * overlap, along the line between their centres; two on top of each other, apart along
 * x, the one earlier in the arrays to the left. Pairs are taken in a fixed order, so
 * the result is always the same. Call once a step, after moving: a crowd settles over
 * a few steps rather than at once, since a push can make a new overlap.
 *
 * Positions are changed in place and kept inside the area, bounced back off its edges.
 *
 * @param {{ x: Float64Array, z: Float64Array, count: number }} discs - Positions, such as
 *   a pool from `data-structures/pool.js`.
 * @param {Object} options
 * @param {number | ((disc: number) => number)} options.radius - Every disc's, or each
 *   one's.
 * @param {number} [options.largest] - The largest radius, needed if `radius` is a
 *   function.
 * @param {number} options.width - The area's extent along x.
 * @param {number} options.depth - The area's extent along z.
 * @param {(disc: number) => boolean} [options.skip] - Discs that are not there.
 * @param {{ dx: Float64Array, dz: Float64Array }} [options.moved] - Arrays this adds to
 *   how far each disc was pushed, to move whatever goes with it.
 *
 * @example
 * ```js
 * separateDiscs(cells, { radius: CELL_RADIUS, width: 800, depth: 600 })
 * ```
 */
export function separateDiscs(discs, options) {
  const { radius, width, depth, skip, moved } = options
  const radiusOf = typeof radius === "number" ? () => radius : radius
  const largest = options.largest ?? radius
  if (!discs.count || !(largest > NOTHING)) return
  indexPoints(
    index,
    discs.x,
    discs.z,
    discs.count,
    width,
    depth,
    largest * BOTH,
  )

  const area = { width, depth, moved }
  for (let disc = 0; disc < discs.count; disc++) {
    if (skip?.(disc)) continue
    const own = radiusOf(disc)
    forEachNear(index, discs.x[disc], discs.z[disc], own + largest, (other) => {
      if (other <= disc || skip?.(other)) return
      pushApart(discs, disc, other, own + radiusOf(other), area)
    })
  }
}

function pushApart(discs, disc, other, reach, area) {
  const dx = discs.x[other] - discs.x[disc]
  const dz = discs.z[other] - discs.z[disc]
  const distance = Math.hypot(dx, dz)
  if (distance >= reach) return
  const ux = distance > NOTHING ? dx / distance : APART_X
  const uz = distance > NOTHING ? dz / distance : APART_Z
  const push = (reach - distance) / HALF
  shift(discs, disc, -ux * push, -uz * push, area)
  shift(discs, other, ux * push, uz * push, area)
}

function shift(discs, disc, dx, dz, { width, depth, moved }) {
  const x = discs.x[disc]
  const z = discs.z[disc]
  discs.x[disc] = reflect(x + dx, width)
  discs.z[disc] = reflect(z + dz, depth)
  if (!moved) return
  moved.dx[disc] += discs.x[disc] - x
  moved.dz[disc] += discs.z[disc] - z
}

function reflect(value, size) {
  if (value < NOTHING) return -value
  if (value > size) return size + size - value
  return value
}
