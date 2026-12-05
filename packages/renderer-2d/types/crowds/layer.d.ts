/** A blank canvas to draw on away from the screen: `OffscreenCanvas` where there is one, a detached `<canvas>` otherwise. */
export function createSurface(
  width: number,
  height: number,
): OffscreenCanvas | HTMLCanvasElement

/** Paints a picture once, for drawing each frame with `ctx.drawImage(layer, x, y)`. */
export function prerender(
  width: number,
  height: number,
  paint: (
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  ) => void,
): OffscreenCanvas | HTMLCanvasElement
