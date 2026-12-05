// A picture that does not change from frame to frame -- a background gradient, a scatter
// of specks, a grid -- is painted once on a canvas of its own and copied with one
// `drawImage` per frame, rather than redrawn path by path. Copying pixels costs the same
// whatever it took to paint them.
//
// Sources:
// - MDN, "Optimizing canvas": "Pre-render similar primitives or repeating objects on an
//   offscreen canvas", and "Use multiple layered canvases for complex scenes".
//   https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
// - web.dev, "Improving HTML5 Canvas performance", section "Pre-render to an off-screen
//   canvas". https://web.dev/articles/canvas-performance
//
// Rejected: a second `<canvas>` element stacked under the game's (MDN's "layered
// canvases"). It needs DOM and CSS around the game's canvas, which the renderer does not
// own, and it would not follow the camera. A surface drawn inside the frame does both.

/**
 * A blank canvas of the given size to draw on away from the screen: an `OffscreenCanvas`
 * where there is one, a detached `<canvas>` element otherwise. Either can be passed to
 * `drawImage`.
 *
 * @param {number} width - In pixels.
 * @param {number} height - In pixels.
 * @returns {OffscreenCanvas | HTMLCanvasElement}
 */
export function createSurface(width, height) {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(width, height)
  }

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

/**
 * Paints a picture once, for drawing many times. `paint` gets the surface's context, its
 * origin at the top left corner; the surface is returned, to keep and draw each frame
 * with `ctx.drawImage(layer, x, y)`.
 *
 * Keep the result for as long as the picture holds: in a closure, a module or a
 * behaviour, not in an entity, which the store copies on every change.
 *
 * @param {number} width - In pixels.
 * @param {number} height - In pixels.
 * @param {(ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D) => void} paint
 * @returns {OffscreenCanvas | HTMLCanvasElement}
 *
 * @example
 * ```js
 * const background = prerender(800, 600, (ctx) => {
 *   const gradient = ctx.createRadialGradient(400, 300, 40, 400, 300, 600)
 *   gradient.addColorStop(0, "#0e2433")
 *   gradient.addColorStop(1, "#03080d")
 *   ctx.fillStyle = gradient
 *   ctx.fillRect(0, 0, 800, 600)
 * })
 *
 * // each frame
 * ctx.drawImage(background, 0, 0)
 * ```
 */
export function prerender(width, height, paint) {
  const surface = createSurface(width, height)
  paint(surface.getContext("2d"))
  return surface
}
