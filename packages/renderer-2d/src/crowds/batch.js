// A crowd drawn one path per style instead of one path per member.
//
// Every `fill` and `stroke` is a call the browser has to rasterise on its own, and every
// change of `fillStyle`, `lineWidth` or `globalAlpha` is state it has to switch. Three
// hundred cells in three colours drawn one by one make three hundred paths and up to
// three hundred style changes; traced into one path per colour, they make three of each.
//
// Sources:
// - MDN, "Optimizing canvas": "Batch canvas calls together. For example, draw a polyline
//   instead of multiple separate lines", and "Avoid unnecessary canvas state changes".
//   https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
// - web.dev, "Improving HTML5 Canvas performance", sections "Batch canvas calls together"
//   and "Avoid unnecessary canvas state changes".
//   https://web.dev/articles/canvas-performance
//
// Rejected: sorting the members by style and drawing them in that order, changing style
// only when it changes. It saves the state changes but not the paths, and sorting
// allocates and reorders what the caller may want in its own order. Grouping keeps each
// style's members in their order and makes one path of them.
//
// What a batch gives up: members of one style are filled together, so they cannot
// overlap one another in a chosen order, and a member of a style drawn earlier is always
// under one of a style drawn later. Draw the layers that must stack (halo, body, nucleus)
// as separate batches, in order.

const FIRST = 0
const FULL_TURN = Math.PI * 2 // eslint-disable-line no-magic-numbers

/**
 * @typedef {Object} BatchStyle
 * @property {string | CanvasGradient | CanvasPattern} [fill] - Fills the path when set.
 * @property {string | CanvasGradient | CanvasPattern} [stroke] - Strokes it when set, after the fill.
 * @property {number} [lineWidth]
 * @property {number} [alpha] - `globalAlpha`, multiplied with the context's own.
 * @property {number[]} [dash] - `setLineDash`.
 * @property {GlobalCompositeOperation} [composite] - `globalCompositeOperation`.
 */

/**
 * Draws many things with one path per style.
 *
 * `styleOf` tells each member's style; members are grouped by the **identity** of what
 * it returns, so return shared objects (constants, or a few made once), not a new one per
 * member. Return `null` to leave a member out. `trace` adds one member's shape to the
 * current path -- `moveTo`, `lineTo`, `arc`, `circle` -- without `beginPath`, `fill` or
 * `stroke`, which the batch does once per style. Styles are drawn in the order they were
 * first met.
 *
 * `items` is an array, or a count for crowds kept in a pool: the members are then the
 * indexes from 0 to `count - 1`.
 *
 * The context is left as it was found.
 *
 * @template T
 * @param {CanvasRenderingContext2D} ctx
 * @param {ArrayLike<T> | number} items
 * @param {(item: T, index: number) => BatchStyle | null | undefined} styleOf
 * @param {(ctx: CanvasRenderingContext2D, item: T, index: number) => void} trace
 *
 * @example
 * ```js
 * const HEALTHY = { fill: "#0d2f33", stroke: "#5eead4", lineWidth: 1.6 }
 * const WOUNDED = { fill: "#0d2f33", stroke: "#5eead4", lineWidth: 1.6, alpha: 0.5 }
 *
 * drawBatched(
 *   ctx,
 *   cells,
 *   (cell) => (cell.health > 0.5 ? HEALTHY : WOUNDED),
 *   (ctx, cell) => circle(ctx, cell.x, -cell.y, cell.radius),
 * )
 * ```
 */
export function drawBatched(ctx, items, styleOf, trace) {
  const isCount = typeof items === "number"
  const count = isCount ? items : items.length
  const groups = new Map()

  for (let index = FIRST; index < count; index++) {
    const item = isCount ? index : items[index]
    const style = styleOf(item, index)
    if (!style) continue

    const members = groups.get(style)
    if (members) members.push(index)
    else groups.set(style, [index])
  }

  for (const [style, members] of groups) {
    ctx.save()
    applyStyle(ctx, style)

    ctx.beginPath()
    for (const index of members) {
      trace(ctx, isCount ? index : items[index], index)
    }

    if (style.fill != null) ctx.fill()
    if (style.stroke != null) ctx.stroke()

    ctx.restore()
  }
}

/**
 * Adds a whole circle to the current path, starting a new subpath for it. Without the
 * `moveTo`, a second circle in the same path would be joined to the first by a line.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius
 */
export function circle(ctx, x, y, radius) {
  ctx.moveTo(x + radius, y)
  ctx.arc(x, y, radius, FIRST, FULL_TURN)
}

function applyStyle(ctx, style) {
  const { fill, stroke, lineWidth, alpha, dash, composite } = style

  if (fill != null) ctx.fillStyle = fill
  if (stroke != null) ctx.strokeStyle = stroke
  if (lineWidth != null) ctx.lineWidth = lineWidth
  if (alpha != null) ctx.globalAlpha *= alpha
  if (dash) ctx.setLineDash(dash)
  if (composite) ctx.globalCompositeOperation = composite
}
