import { putChar } from "@inglorious/utils/data-structures/text-grid.js"

// A text grid (`@inglorious/utils/data-structures/text-grid.js`) drawn on a canvas: the
// look of a terminal or a roguelike, from the Cyber Vikings hackathon game.
//
// Backgrounds go first, then characters, so a character is never covered by the next
// cell's background. Neighbouring cells of one background on a row are one `fillRect`,
// and the fill colour is only set when it changes: on a screen of a few thousand cells,
// mostly blank and in a handful of colours, state changes cost more than the drawing
// (MDN, "Optimizing canvas": "avoid unnecessary canvas state changes",
// https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas).
//
// Each character is drawn on its own, centred in its cell. Rejected: one `fillText` per
// run of a colour. A font's advance is never exactly the cell's width, so a long run
// drifts off the grid, and box-drawing lines stop meeting the cells around them.
//
// Without a font of its own, the grid takes a monospace one sized so that a character is
// exactly a cell wide, measured once per context and cell size: box-drawing lines then
// meet across columns whatever font the system picks for the list. Cells about twice as
// high as they are wide (a terminal's 80x30 in 800x600) make them meet across rows too.
//
// The grid is placed on whole pixels: at a fractional offset (a screen shake), a
// background's top and bottom edges are both blended with the canvas, and a faint line
// shows between rows of the same colour.

const ORIGIN = 0
const FIRST = 0
const NEXT = 1
const MIDDLE = 0.5
const BLANK = " "
const DEFAULT_FAMILY =
  'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace'
const PROBE_SIZE = 100 // pixels, a size large enough to measure an advance precisely
const PROBE = "M"
const DEFAULT_GLYPHS = "#*+·"

const fontsPerContext = new WeakMap()

/**
 * Draws a text grid with its bottom left corner on the context's origin -- the entity's
 * position, in a `render` -- and row 0 at the top, like every renderer here. `x` and `y`
 * move it by canvas pixels, for a screen shake.
 *
 * Without a `font`, a monospace one is sized so that a character fills a cell's width,
 * no taller than the cell. Cells twice as high as wide make box-drawing lines meet both
 * across and down.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {import("@inglorious/utils/data-structures/text-grid.js").TextGrid} grid
 * @param {Object} layout
 * @param {number} layout.cellWidth - In pixels.
 * @param {number} layout.cellHeight - In pixels.
 * @param {string} [layout.font] - A CSS font, best a monospace one a cell wide; by
 *   default one sized to the cell.
 * @param {number} [layout.x=0] - Pixels to the right.
 * @param {number} [layout.y=0] - Pixels down.
 *
 * @example
 * ```js
 * const grid = createTextGrid(80, 30)
 * const LAYOUT = { cellWidth: 10, cellHeight: 20 }
 *
 * const Screen = {
 *   render(entity, ctx, api) {
 *     clearTextGrid(grid)
 *     putText(grid, 2, 1, `SCORE ${api.getEntity("score").value}`)
 *     drawTextGrid(ctx, grid, LAYOUT)
 *   },
 * }
 * ```
 */
export function drawTextGrid(ctx, grid, layout) {
  const { cellWidth, cellHeight, x = ORIGIN, y = ORIGIN } = layout
  const font = layout.font ?? cellFont(ctx, cellWidth, cellHeight)
  const { columns, rows, chars, colors, backgrounds } = grid

  ctx.save()
  ctx.translate(Math.round(x), Math.round(y) - rows * cellHeight)
  ctx.font = font
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"

  let fill = null

  for (let row = FIRST; row < rows; row++) {
    const start = row * columns
    let column = FIRST
    while (column < columns) {
      const background = backgrounds[start + column]
      let end = column + NEXT
      while (end < columns && backgrounds[start + end] === background) end++

      if (background !== null) {
        if (background !== fill) {
          ctx.fillStyle = background
          fill = background
        }
        ctx.fillRect(
          column * cellWidth,
          row * cellHeight,
          (end - column) * cellWidth,
          cellHeight,
        )
      }
      column = end
    }
  }

  for (let row = FIRST; row < rows; row++) {
    const start = row * columns
    const middle = (row + MIDDLE) * cellHeight
    for (let column = FIRST; column < columns; column++) {
      const char = chars[start + column]
      if (char === BLANK) continue

      const color = colors[start + column]
      if (color !== fill) {
        ctx.fillStyle = color
        fill = color
      }
      ctx.fillText(char, (column + MIDDLE) * cellWidth, middle)
    }
  }

  ctx.restore()
}

/**
 * Writes the particles of a particles entity (`createParticles` in
 * `@inglorious/engine/behaviors/particles.js`) into a text grid as characters, each in
 * its burst's colour. A particle's character follows its age through `glyphs`, first to
 * last, so a burst of `"#*+·"` thins out as it fades.
 *
 * Particles live in the world, in pixels, so bursts, velocities and gravity are given as
 * for any other particles; the grid is taken to stand on the world's origin, as it does
 * when its entity is at `v(0, 0, 0)`. Particles outside the grid are left out.
 *
 * @param {import("@inglorious/utils/data-structures/text-grid.js").TextGrid} grid
 * @param {Object} entity - A particles entity.
 * @param {Object} layout - The one given to `drawTextGrid`.
 * @param {number} layout.cellWidth
 * @param {number} layout.cellHeight
 * @param {string} [glyphs="#*+·"] - From youngest to oldest.
 */
export function putParticles(grid, entity, layout, glyphs = DEFAULT_GLYPHS) {
  const { cellWidth, cellHeight } = layout
  const { particles: pool, tints } = entity
  const look = [...glyphs]
  const style = { color: undefined }

  for (let index = FIRST; index < pool.count; index++) {
    const column = Math.floor(pool.x[index] / cellWidth)
    const row =
      grid.rows -
      NEXT -
      Math.floor((pool.y[index] + pool.z[index]) / cellHeight)
    const age = pool.age[index] / pool.life[index]
    const glyph =
      look[Math.min(look.length - NEXT, Math.floor(age * look.length))]

    style.color = tints[pool.tint[index]]
    putChar(grid, column, row, glyph, style)
  }
}

function cellFont(ctx, cellWidth, cellHeight) {
  let fonts = fontsPerContext.get(ctx)
  if (!fonts) {
    fonts = new Map()
    fontsPerContext.set(ctx, fonts)
  }

  const key = `${cellWidth}|${cellHeight}`
  let font = fonts.get(key)
  if (!font) {
    ctx.save()
    ctx.font = `${PROBE_SIZE}px ${DEFAULT_FAMILY}`
    const advance = ctx.measureText(PROBE).width / PROBE_SIZE
    ctx.restore()

    const size = Math.min(cellHeight, cellWidth / advance)
    font = `${size}px ${DEFAULT_FAMILY}`
    fonts.set(key, font)
  }

  return font
}
