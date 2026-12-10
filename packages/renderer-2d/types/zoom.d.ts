/**
 * Closes in on a point of a `width` × `height` frame: with `closeness` 1 the point is in
 * the middle, `zoom` times larger; with 0 the frame as it is; eased in between.
 */
export function zoomOn(
  ctx: CanvasRenderingContext2D,
  size: readonly [width: number, height: number],
  point: readonly [x: number, y: number, z: number],
  zoom: number,
  closeness: number,
): void
