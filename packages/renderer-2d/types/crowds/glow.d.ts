/** The cached halo sprite for a colour and radius (rounded up to whole pixels), kept per context. */
export function glowSprite(
  ctx: CanvasRenderingContext2D,
  color: string,
  radius: number,
): OffscreenCanvas | HTMLCanvasElement

/** Draws a halo centred on `x, y` in canvas coordinates. Wrap a batch of them in `additively`. */
export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  opacity?: number,
): void

/** Runs `draw` with `globalCompositeOperation = "lighter"`, then restores the context. */
export function additively(
  ctx: CanvasRenderingContext2D,
  draw: () => void,
): void
