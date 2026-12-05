export interface BatchStyle {
  /** Fills the path when set. */
  fill?: string | CanvasGradient | CanvasPattern
  /** Strokes the path when set, after the fill. */
  stroke?: string | CanvasGradient | CanvasPattern
  lineWidth?: number
  /** Multiplied with the context's `globalAlpha`. */
  alpha?: number
  dash?: number[]
  composite?: GlobalCompositeOperation
}

/**
 * Draws many things with one path per style. Members are grouped by the identity of the
 * style `styleOf` returns (`null` leaves one out); `trace` adds one member's shape to the
 * path. `items` is an array, or a count whose members are the indexes `0..count - 1`.
 */
export function drawBatched<T>(
  ctx: CanvasRenderingContext2D,
  items: ArrayLike<T>,
  styleOf: (item: T, index: number) => BatchStyle | null | undefined,
  trace: (ctx: CanvasRenderingContext2D, item: T, index: number) => void,
): void
export function drawBatched(
  ctx: CanvasRenderingContext2D,
  items: number,
  styleOf: (index: number) => BatchStyle | null | undefined,
  trace: (ctx: CanvasRenderingContext2D, index: number) => void,
): void

/** Adds a whole circle to the current path, as a subpath of its own. */
export function circle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): void
