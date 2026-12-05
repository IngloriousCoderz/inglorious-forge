import type { ParticlesEntity } from "@inglorious/engine/behaviors/particles.js"
import type { TextGrid } from "@inglorious/utils/data-structures/text-grid.js"

/** The size of a cell on the canvas, shared by `drawTextGrid` and `putParticles`. */
export interface TextGridLayout {
  cellWidth: number
  cellHeight: number
  /** A CSS font, best a monospace one a cell wide; by default one sized to the cell. */
  font?: string
  /** Canvas pixels to the right, for a screen shake. Rounded. */
  x?: number
  /** Canvas pixels down, for a screen shake. Rounded. */
  y?: number
}

/** Draws a text grid with its bottom left corner on the context's origin, row 0 at the top. */
export function drawTextGrid(
  ctx: CanvasRenderingContext2D,
  grid: TextGrid,
  layout: TextGridLayout,
): void

/**
 * Writes a particles entity into a text grid standing on the world's origin, one
 * character per particle, stepping through `glyphs` (default `"#*+·"`) as it ages.
 */
export function putParticles(
  grid: TextGrid,
  entity: ParticlesEntity,
  layout: Pick<TextGridLayout, "cellWidth" | "cellHeight">,
  glyphs?: string,
): void
