/**
 * Scratch typed arrays, reused from one call to the next to spare the garbage
 * collector: what a function stepping a simulation needs for a moment every frame,
 * such as the previous values of a field it is smoothing.
 *
 * A scratch array is not state. It is shared by everyone asking for the same name and
 * length, so whoever takes one fills it before reading it, and is done with it before
 * anyone else asks for that name. Prefix names with the module asking for them.
 */

const buffers = new Map()

/**
 * A typed array of `length` elements of `Type`, the same one every time the same
 * name, length and type are asked for. Its contents are whatever was left in it.
 * @param {string} name
 * @param {number} length
 * @param {Function} [Type=Float64Array]
 * @returns {ArrayLike<number>}
 */
export function scratch(name, length, Type = Float64Array) {
  const key = `${name}:${length}:${Type.name}`
  let buffer = buffers.get(key)
  if (!buffer) {
    buffer = new Type(length)
    buffers.set(key, buffer)
  }
  return buffer
}
