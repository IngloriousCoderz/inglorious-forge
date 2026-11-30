const DEFAULT_LAYER = 0
const Y = 1
const Z = 2

/**
 * The order things are drawn in, as a comparator: by `layer`, then from low to high
 * (`y`), then from the back of the scene to the front (high `z` first).
 *
 * Shared by the renderers, which draw in this order, and by hit testing, which looks in
 * the reverse one: what the pointer lands on is what is drawn on top.
 *
 * @param {{ layer?: number, position: number[] }} a
 * @param {{ layer?: number, position: number[] }} b
 * @returns {number}
 */
export function drawOrder(a, b) {
  return (
    (a.layer ?? DEFAULT_LAYER) - (b.layer ?? DEFAULT_LAYER) ||
    a.position[Y] - b.position[Y] ||
    b.position[Z] - a.position[Z]
  )
}
