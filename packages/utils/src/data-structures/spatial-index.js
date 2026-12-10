/**
 * Who is near whom among many points on a flat area, to answer questions such as "how
 * crowded is it here" without comparing every point with every other.
 *
 * The area is cut into square buckets and the points are sorted by bucket, so a
 * question about a small circle only looks at the few buckets it touches. Built from
 * typed arrays of coordinates (x along the width, z along the depth, as in a field),
 * and rebuilt whenever the points move: building is linear in their number.
 *
 * The index keeps its own copy of the points it was built from, so it keeps
 * answering about them while the originals change, and reuses its buffers from one
 * build to the next, allocating only when it needs more room.
 */

const EMPTY = 0
const MIN_ONE = 1
const NONE = -1
const NO_LIMIT = Infinity

/**
 * An empty index, to fill with `indexPoints`. Keep it and build it again every time
 * the points move: its buffers are reused.
 * @returns {Object}
 */
export function createSpatialIndex() {
  return {
    columns: MIN_ONE,
    rows: MIN_ONE,
    bucketSize: MIN_ONE,
    count: EMPTY,
    start: new Int32Array(MIN_ONE + MIN_ONE),
    fill: new Int32Array(MIN_ONE),
    bucketOf: new Int32Array(EMPTY),
    x: new Float64Array(EMPTY),
    z: new Float64Array(EMPTY),
    label: new Int32Array(EMPTY),
  }
}

/**
 * Builds the index from the first `count` points of `x` and `z`, over an area of
 * `width` by `depth` cut into buckets of `bucketSize`. A bucket as wide as the radius
 * most questions ask about is a good choice. Points outside the area count as in the
 * nearest bucket.
 * @param {Object} index - From `createSpatialIndex`, changed in place.
 * @param {ArrayLike<number>} x
 * @param {ArrayLike<number>} z
 * @param {number} count
 * @param {number} width
 * @param {number} depth
 * @param {number} bucketSize
 * @returns {Object} The index.
 */
export function indexPoints(index, x, z, count, width, depth, bucketSize) {
  const columns = Math.max(MIN_ONE, Math.ceil(width / bucketSize))
  const rows = Math.max(MIN_ONE, Math.ceil(depth / bucketSize))
  const buckets = columns * rows
  makeRoom(index, buckets, count)
  Object.assign(index, { columns, rows, bucketSize, count })

  const { start, fill, bucketOf } = index
  start.fill(EMPTY, EMPTY, buckets + MIN_ONE)
  for (let point = 0; point < count; point++) {
    const column = clamp(Math.floor(x[point] / bucketSize), columns)
    const row = clamp(Math.floor(z[point] / bucketSize), rows)
    const bucket = row * columns + column
    bucketOf[point] = bucket
    start[bucket + MIN_ONE]++
  }
  for (let bucket = 0; bucket < buckets; bucket++) {
    start[bucket + MIN_ONE] += start[bucket]
  }

  fill.set(start.subarray(EMPTY, buckets))
  for (let point = 0; point < count; point++) {
    const slot = fill[bucketOf[point]]++
    index.x[slot] = x[point]
    index.z[slot] = z[point]
    index.label[slot] = point
  }

  return index
}

/**
 * How many indexed points lie within `radius` of a point, counting up to `limit`.
 * @param {Object} index
 * @param {number} x
 * @param {number} z
 * @param {number} radius
 * @param {number} [limit=Infinity]
 * @returns {number}
 */
export function countNear(index, x, z, radius, limit = NO_LIMIT) {
  let found = EMPTY
  findNear(index, x, z, radius, () => ++found >= limit)
  return found
}

/**
 * The first indexed point within `radius` of a point for which `accept(point)` says
 * yes, by its place among the points the index was built from; -1 if none. Buckets
 * are searched in a fixed order, so the answer is always the same.
 * @param {Object} index
 * @param {number} x
 * @param {number} z
 * @param {number} radius
 * @param {(point: number) => boolean} [accept] - Any point, if left out.
 * @returns {number}
 */
export function findNear(index, x, z, radius, accept = always) {
  const { columns, rows, bucketSize, start, label } = index
  const fromColumn = clamp(Math.floor((x - radius) / bucketSize), columns)
  const toColumn = clamp(Math.floor((x + radius) / bucketSize), columns)
  const fromRow = clamp(Math.floor((z - radius) / bucketSize), rows)
  const toRow = clamp(Math.floor((z + radius) / bucketSize), rows)
  const squared = radius * radius

  for (let row = fromRow; row <= toRow; row++) {
    for (let column = fromColumn; column <= toColumn; column++) {
      const bucket = row * columns + column
      for (let slot = start[bucket]; slot < start[bucket + MIN_ONE]; slot++) {
        const dx = index.x[slot] - x
        const dz = index.z[slot] - z
        if (dx * dx + dz * dz <= squared && accept(label[slot])) {
          return label[slot]
        }
      }
    }
  }

  return NONE
}

/**
 * Calls `visit(point)` for every indexed point within `radius` of a point, by its place
 * among the points the index was built from, always in the same order.
 * @param {Object} index
 * @param {number} x
 * @param {number} z
 * @param {number} radius
 * @param {(point: number) => void} visit
 */
export function forEachNear(index, x, z, radius, visit) {
  findNear(index, x, z, radius, (point) => {
    visit(point)
    return false
  })
}

function makeRoom(index, buckets, count) {
  if (index.start.length < buckets + MIN_ONE) {
    index.start = new Int32Array(buckets + MIN_ONE)
    index.fill = new Int32Array(buckets)
  }
  if (index.x.length < count) {
    index.bucketOf = new Int32Array(count)
    index.x = new Float64Array(count)
    index.z = new Float64Array(count)
    index.label = new Int32Array(count)
  }
}

function clamp(cell, cells) {
  return Math.min(cells - MIN_ONE, Math.max(EMPTY, cell))
}

function always() {
  return true
}
