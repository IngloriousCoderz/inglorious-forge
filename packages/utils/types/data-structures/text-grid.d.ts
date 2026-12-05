/** A screen of coloured characters, row-major, row 0 at the top. Plain data. */
export interface TextGrid {
  columns: number
  rows: number
  /** The colour of a cell written without one, and of a cleared cell. */
  color: string
  chars: string[]
  colors: string[]
  backgrounds: (string | null)[]
}

/** How a write looks. A missing `background` keeps the cell's; `null` removes it. */
export interface TextGridStyle {
  color?: string
  background?: string | null
}

export interface TextStyle extends TextGridStyle {
  /** Where the text sits on its column: starting there, centred on it, or ending just before it. */
  align?: "left" | "center" | "right"
}

export interface BoxStyle extends TextGridStyle {
  /** A name from `BORDERS`, or six characters of your own in its order. */
  border?: "single" | "double" | "heavy" | "round" | (string & {})
}

export interface TextGridCell {
  char: string
  color: string
  background: string | null
}

/** A box's border characters: top left, top right, bottom left, bottom right, horizontal, vertical. */
export const BORDERS: {
  single: string
  double: string
  heavy: string
  round: string
}

/** An empty grid: every cell a space in `color` (default white), with no background. */
export function createTextGrid(
  columns: number,
  rows: number,
  color?: string,
): TextGrid

/** Blanks every cell. */
export function clearTextGrid(grid: TextGrid): void

/** Writes one character at the nearest cell; outside the grid it is ignored. */
export function putChar(
  grid: TextGrid,
  column: number,
  row: number,
  char: string,
  style?: TextGridStyle,
): void

/** What a cell holds; a blank cell outside the grid. */
export function cellAt(
  grid: TextGrid,
  column: number,
  row: number,
): TextGridCell

/** Writes a line of text, one code point per cell, cut at the grid's edges. */
export function putText(
  grid: TextGrid,
  column: number,
  row: number,
  text: string,
  style?: TextStyle,
): void

/** Fills a rectangle of cells with `char` (a space by default). */
export function fillCells(
  grid: TextGrid,
  column: number,
  row: number,
  width: number,
  height: number,
  style?: TextGridStyle,
  char?: string,
): void

/** Draws a box's border with box-drawing characters, leaving its inside alone. */
export function putBox(
  grid: TextGrid,
  column: number,
  row: number,
  width: number,
  height: number,
  style?: BoxStyle,
): void

/** A bar `width` characters long, filled for `fraction` of it: `bar(10, 0.7)` is `"███████░░░"`. */
export function bar(
  width: number,
  fraction: number,
  full?: string,
  empty?: string,
): string

/** The grid's characters as lines of text, top row first. */
export function textGridLines(grid: TextGrid): string[]
