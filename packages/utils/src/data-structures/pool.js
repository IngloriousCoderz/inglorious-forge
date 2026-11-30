/**
 * A crowd of things kept as one typed array per property (a struct of arrays):
 * particles, agents, bullets, anything there are thousands of and that a loop goes
 * through as a whole. A loop over a few typed arrays is many times faster than one
 * over thousands of objects, and allocates nothing.
 *
 * A thing is an index from 0 to `count - 1`, and its properties are read straight
 * from the arrays: `pool.x[index]`. A property may take several slots per thing, its
 * `stride`: those of thing `index` start at `index * stride`.
 *
 * The pool is a plain object of numbers and typed arrays, so `structuredClone` copies
 * it and a store can keep it in an entity. Removing a thing moves the last one into
 * its place, so indexes are not stable: give each thing an id of its own if it has
 * to be recognised later.
 */

const EMPTY = 0
const ONE_SLOT = 1
const NEXT = 1
const NOTHING = 0
const NO_ROOM = -1
const RESERVED = new Set(["count", "capacity", "layout"])

/**
 * A pool with room for `capacity` things, empty.
 *
 * Each property of `schema` is a typed array constructor, or `{ type, stride, fill }`
 * for one taking `stride` slots per thing (1) or starting at `fill` (0) when a thing
 * is added.
 *
 * @example
 * const agents = createPool(1000, {
 *   x: Float64Array,
 *   z: Float64Array,
 *   genome: { type: Uint8Array, stride: 24 },
 *   host: { type: Int32Array, fill: -1 },
 * })
 *
 * @param {number} capacity
 * @param {Object<string, Function | { type: Function, stride?: number, fill?: number }>} schema
 * @returns {Object} `count`, `capacity`, `layout` (each property's `stride` and `fill`)
 *   and one typed array per property.
 */
export function createPool(capacity, schema) {
  const pool = { count: EMPTY, capacity, layout: {} }

  for (const [name, spec] of Object.entries(schema)) {
    if (RESERVED.has(name)) {
      throw new Error(`"${name}" is reserved by the pool`)
    }
    const {
      type,
      stride = ONE_SLOT,
      fill = NOTHING,
    } = typeof spec === "function" ? { type: spec } : spec
    pool[name] = new type(capacity * stride).fill(fill)
    pool.layout[name] = { stride, fill }
  }

  return pool
}

/**
 * Adds a thing at the end, every property at its `fill`.
 * @param {Object} pool
 * @returns {number} Its index, or -1 if the pool is full.
 */
export function addTo(pool) {
  if (pool.count >= pool.capacity) return NO_ROOM

  const index = pool.count++
  for (const name in pool.layout) {
    const { stride, fill } = pool.layout[name]
    pool[name].fill(fill, index * stride, (index + NEXT) * stride)
  }
  return index
}

/**
 * Takes a thing out, moving the last one into its place.
 *
 * Whatever refers to things by index has to follow the move: the thing that was at
 * the returned index is now at `index`. When the last one is removed, nothing moves
 * and the two are the same.
 *
 * @param {Object} pool
 * @param {number} index
 * @returns {number} The index the moved thing had.
 */
export function removeFrom(pool, index) {
  const last = --pool.count
  if (index === last) return last

  for (const name in pool.layout) {
    const { stride } = pool.layout[name]
    const array = pool[name]
    if (stride === ONE_SLOT) array[index] = array[last]
    else array.copyWithin(index * stride, last * stride, (last + NEXT) * stride)
  }
  return last
}
