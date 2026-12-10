import { smoothstep } from "@inglorious/utils/math/easing.js"

// A camera that closes in on a point of a frame and pulls back out to the whole of it,
// for a spotlight on one thing in a crowd, a cut-in, or a scene opening on a detail.
// It works in the frame's own coordinates, as every `render` does: the bottom left
// corner at the origin, the frame spanning `-height` to 0 on the canvas, a point's
// height up the frame being its `y + z`.
//
// The camera eases with `smoothstep` itself, so `closeness` can grow evenly with time
// and the move still starts and lands gently.

const NO_ZOOM = 1
const HALF = 2

/**
 * Closes in on a point of a `width` by `height` frame: with `closeness` 1 the point is
 * in the middle of the frame, `zoom` times larger; with 0 the frame shows as it is; in
 * between it eases from one to the other. Call between `ctx.save()` and
 * `ctx.restore()`, then draw the frame as usual.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[]} size - The frame's `[width, height]`, such as the game's `size`.
 * @param {number[]} point - The point to close in on, `[x, y, z]`.
 * @param {number} zoom - How much larger it is once close.
 * @param {number} closeness - 0 (the whole frame) to 1 (close).
 *
 * @example
 * ```js
 * ctx.save()
 * zoomOn(ctx, game.size, hero.position, 3, closeness)
 * drawWorld(ctx)
 * ctx.restore()
 * ```
 */
export function zoomOn(ctx, [width, height], [x, y, z], zoom, closeness) {
  const eased = smoothstep(closeness)
  const scale = NO_ZOOM + (zoom - NO_ZOOM) * eased
  const up = y + z
  const anchorX = x + (width / HALF - x) * eased
  const anchorY = -up + (-height / HALF + up) * eased
  ctx.translate(anchorX, anchorY)
  ctx.scale(scale, scale)
  ctx.translate(-x, up)
}
