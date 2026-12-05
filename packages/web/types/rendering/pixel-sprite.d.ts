import type {
  PixelPalette,
  PixelRows,
} from "@inglorious/utils/data-structures/pixels.js"
import type { TemplateResult } from "lit-html"

export interface PixelSpriteOptions {
  class?: string
  /** Its accessible name. Without one the sprite is decorative (`aria-hidden`). */
  label?: string
}

/**
 * Pixel art as an inline `<svg>`, one `<rect>` per run of colour in a `viewBox` of one
 * unit per pixel. Size it with CSS; colours may be CSS variables.
 */
export function pixelSprite(
  rows: PixelRows,
  palette: PixelPalette,
  options?: PixelSpriteOptions,
): TemplateResult
