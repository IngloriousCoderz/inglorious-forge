import type {
  PixelPalette,
  PixelRows,
} from "@inglorious/utils/data-structures/pixels.js"

/** Paints pixel art with its top left corner at `x, y`, one `fillRect` per run of colour. */
export function paintPixels(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  rows: PixelRows,
  palette: PixelPalette,
  x?: number,
  y?: number,
  scale?: number,
): void

/** Pixel art painted once on a surface of its own, for `ctx.drawImage` each frame. */
export function pixelSprite(
  rows: PixelRows,
  palette: PixelPalette,
  scale?: number,
): OffscreenCanvas | HTMLCanvasElement

/** A sprite sheet of pixel-art frames for `renderSprite`: frame `i` is tile `i`. */
export interface PixelSheet {
  /** Give it to the `Images` with `set(id, surface)`; keep it out of entities. */
  surface: OffscreenCanvas | HTMLCanvasElement
  imageSize: [width: number, height: number]
  tileSize: [width: number, height: number]
}

/** Lays pixel-art frames side by side; smaller frames stand on the tile's bottom, centred. */
export function pixelSheet(
  frames: readonly PixelRows[],
  palette: PixelPalette,
  scale?: number,
): PixelSheet
