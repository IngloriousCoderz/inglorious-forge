// A screen of coloured characters: a grid of cells, each a character with a colour and
// an optional background, composed with a few writes (a character, a line of text, a
// filled area, a box, a bar) and then drawn or printed as a whole.
//
// It is how a terminal shows things, and how roguelikes and text-mode games look. Kept as
// plain data, one array per property, it is the same grid for a canvas
// (`@inglorious/renderer-2d/text-grid.js`), a `<pre>`, a terminal, or a test that compares
// it with the lines it should read as (`textGridLines`).
//
// One cell holds one code point, so `"🚀"` takes one cell (a terminal would give it two,
// as it does to Chinese characters: wide characters are left to the caller).
//
// The box characters are Unicode's Box Drawing block (U+2500-U+257F), which every
// monospace font has: https://en.wikipedia.org/wiki/Box-drawing_characters
//
// Rejected: a `Grid` class (as the Cyber Vikings hackathon game wrote it). The engine's
// store copies entities with `structuredClone`, which keeps plain objects and arrays but
// drops a class's methods, so a grid that is plain data can also live in an entity.

const BLANK = " "
const DEFAULT_COLOR = "white"
const NO_BACKGROUND = null
const FIRST = 0
const NEXT = 1
const HALF = 2
const NOTHING = 0
const WHOLE = 1
const LEFT = "left"
const CENTER = "center"
const RIGHT = "right"
const DEFAULT_BORDER = "single"
const FULL_BLOCK = "█"
const LIGHT_SHADE = "░"

/**
 * The characters of a box's border, in this order: top left, top right, bottom left,
 * bottom right, horizontal, vertical.
 */
export const BORDERS = {
  single: "┌┐└┘─│",
  double: "╔╗╚╝═║",
  heavy: "┏┓┗┛━┃",
  round: "╭╮╰╯─│",
}

const TOP_LEFT = 0
const TOP_RIGHT = 1
const BOTTOM_LEFT = 2
const BOTTOM_RIGHT = 3
const HORIZONTAL = 4
const VERTICAL = 5

/**
 * An empty grid, `columns` wide and `rows` high: every cell a space in `color`, with no
 * background.
 *
 * Cells are row-major, as on a board: the cell at `column, row` is at
 * `row * columns + column` in `chars`, `colors` and `backgrounds`. Row 0 is the top row,
 * as on a screen.
 *
 * @param {number} columns
 * @param {number} rows
 * @param {string} [color="white"] - The colour of a cell written without one, and of a
 *   cleared cell.
 * @returns {{ columns: number, rows: number, color: string, chars: string[], colors: string[], backgrounds: (string | null)[] }}
 */
export function createTextGrid(columns, rows, color = DEFAULT_COLOR) {
  const cells = columns * rows
  const grid = {
    columns,
    rows,
    color,
    chars: new Array(cells),
    colors: new Array(cells),
    backgrounds: new Array(cells),
  }
  clearTextGrid(grid)
  return grid
}

/**
 * Blanks every cell: a space in the grid's colour, with no background. Compose a frame
 * by clearing the grid, then writing it again from the game's state.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 */
export function clearTextGrid(grid) {
  grid.chars.fill(BLANK)
  grid.colors.fill(grid.color)
  grid.backgrounds.fill(NO_BACKGROUND)
}

/**
 * Writes one character. Positions are rounded to the nearest cell, so something moving
 * between cells can be put where it is; a cell outside the grid is ignored, so things can
 * leave the screen without checks.
 *
 * The character takes `style.color`, or the grid's colour. The background changes only
 * when `style` has one (`null` removes it), so text written over a filled panel keeps the
 * panel's background.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @param {number} column
 * @param {number} row
 * @param {string} char - One code point.
 * @param {{ color?: string, background?: string | null }} [style]
 */
export function putChar(grid, column, row, char, style) {
  const index = indexOf(grid, column, row)
  if (index === undefined) return

  grid.chars[index] = char
  grid.colors[index] = style?.color ?? grid.color
  if (style?.background !== undefined)
    grid.backgrounds[index] = style.background
}

/**
 * What a cell holds; a blank cell for one outside the grid.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @param {number} column
 * @param {number} row
 * @returns {{ char: string, color: string, background: string | null }}
 */
export function cellAt(grid, column, row) {
  const index = indexOf(grid, column, row)
  if (index === undefined) {
    return { char: BLANK, color: grid.color, background: NO_BACKGROUND }
  }

  return {
    char: grid.chars[index],
    color: grid.colors[index],
    background: grid.backgrounds[index],
  }
}

/**
 * Writes a line of text, one code point per cell, cut where it leaves the grid.
 *
 * `style.align` says where the text sits on `column`: starting there (`"left"`, the
 * default), centred on it (`"center"`), or ending just before it (`"right"`), as canvas
 * text does. So `grid.columns / 2` centres a line on the grid, and `grid.columns` puts it
 * against the right edge. Where a line cannot be centred exactly, it leans right.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @param {number} column
 * @param {number} row
 * @param {string} text
 * @param {{ color?: string, background?: string | null, align?: "left" | "center" | "right" }} [style]
 *
 * @example
 * ```js
 * putText(grid, grid.columns / 2, 0, "GAME OVER", { color: "red", align: "center" })
 * ```
 */
export function putText(grid, column, row, text, style) {
  const chars = [...text]
  const align = style?.align ?? LEFT
  let start
  if (align === LEFT) start = Math.round(column)
  else if (align === CENTER) start = Math.round(column - chars.length / HALF)
  else if (align === RIGHT) start = Math.round(column) - chars.length
  else throw new Error(`Unknown text align "${align}"`)

  for (let offset = FIRST; offset < chars.length; offset++) {
    putChar(grid, start + offset, row, chars[offset], style)
  }
}

/**
 * Fills a rectangle of cells with one character, a space unless `char` says otherwise:
 * with `style.background`, a panel to write on.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @param {number} column - The left column.
 * @param {number} row - The top row.
 * @param {number} width - In cells.
 * @param {number} height - In cells.
 * @param {{ color?: string, background?: string | null }} [style]
 * @param {string} [char=" "]
 */
export function fillCells(
  grid,
  column,
  row,
  width,
  height,
  style,
  char = BLANK,
) {
  for (let down = FIRST; down < height; down++) {
    for (let across = FIRST; across < width; across++) {
      putChar(grid, column + across, row + down, char, style)
    }
  }
}

/**
 * Draws a box's border with box-drawing characters, leaving its inside as it is.
 * `style.border` picks the line: `"single"` (the default), `"double"`, `"heavy"` or
 * `"round"` (see `BORDERS`), or six characters of your own in `BORDERS`' order.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @param {number} column - The left column.
 * @param {number} row - The top row.
 * @param {number} width - In cells, borders included.
 * @param {number} height - In cells, borders included.
 * @param {{ color?: string, background?: string | null, border?: string }} [style]
 */
export function putBox(grid, column, row, width, height, style) {
  const border = style?.border ?? DEFAULT_BORDER
  const chars = [...(BORDERS[border] ?? border)]
  if (chars.length !== BORDERS.single.length) {
    throw new Error(`Unknown box border "${border}"`)
  }

  const right = column + width - NEXT
  const bottom = row + height - NEXT
  for (let across = column + NEXT; across < right; across++) {
    putChar(grid, across, row, chars[HORIZONTAL], style)
    putChar(grid, across, bottom, chars[HORIZONTAL], style)
  }
  for (let down = row + NEXT; down < bottom; down++) {
    putChar(grid, column, down, chars[VERTICAL], style)
    putChar(grid, right, down, chars[VERTICAL], style)
  }
  putChar(grid, column, row, chars[TOP_LEFT], style)
  putChar(grid, right, row, chars[TOP_RIGHT], style)
  putChar(grid, column, bottom, chars[BOTTOM_LEFT], style)
  putChar(grid, right, bottom, chars[BOTTOM_RIGHT], style)
}

/**
 * A bar `width` characters long, filled for `fraction` of it (clamped between 0 and 1,
 * rounded to whole characters): health, progress, a timer. Write it with `putText`.
 *
 * @param {number} width - In characters.
 * @param {number} fraction - How full, from 0 to 1.
 * @param {string} [full="█"]
 * @param {string} [empty="░"]
 * @returns {string}
 *
 * @example
 * ```js
 * putText(grid, 2, 1, `HP [${bar(10, hp / maxHp)}]`, { color: "lime" })
 * // HP [███████░░░]
 * ```
 */
export function bar(width, fraction, full = FULL_BLOCK, empty = LIGHT_SHADE) {
  const clamped = Math.min(WHOLE, Math.max(NOTHING, fraction))
  const filled = Math.round(width * clamped)
  return full.repeat(filled) + empty.repeat(width - filled)
}

/**
 * The grid's characters as lines of text, top row first, without colours: to print the
 * grid in a terminal or a `<pre>`, or to compare it with what it should read as in a test.
 *
 * @param {ReturnType<typeof createTextGrid>} grid
 * @returns {string[]}
 */
export function textGridLines(grid) {
  const lines = []
  for (let row = FIRST; row < grid.rows; row++) {
    const start = row * grid.columns
    lines.push(grid.chars.slice(start, start + grid.columns).join(""))
  }
  return lines
}

function indexOf(grid, column, row) {
  const across = Math.round(column)
  const down = Math.round(row)
  if (across < FIRST || down < FIRST) return undefined
  if (across >= grid.columns || down >= grid.rows) return undefined
  return down * grid.columns + across
}
