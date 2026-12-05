/** Neighbouring pixels of one colour on one row. */
export interface PixelRun {
  x: number
  y: number
  length: number
  color: string
}

/** Pixel art as text: one string per row, top first; one character per pixel. */
export type PixelRows = readonly string[]

/** A colour per character; `null` makes that character transparent. */
export type PixelPalette = Readonly<Record<string, string | null>>

/**
 * Reads pixel art written as text into runs of colour, left to right, top to bottom.
 * `.` and spaces are transparent; a character missing from the palette throws. The art
 * is as wide as its longest row.
 */
export function pixelRuns(
  rows: PixelRows,
  palette: PixelPalette,
): { width: number; height: number; runs: PixelRun[] }
