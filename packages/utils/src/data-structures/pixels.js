// Pixel art written as text: each string is a row, each character a pixel, looked up in
// a palette. Small sprites and icons can then live in the code, be read in a diff, have
// their colours swapped (a palette is just an object) and be put together from parts
// (rows are just arrays), with no image to draw in an editor and load.
//
// This is the idea of XPM, the X Window System's pixmap format: an image as C strings,
// one character per pixel, with a table from characters to colours.
// https://en.wikipedia.org/wiki/X_PixMap
//
// Two hackathon games wrote this on their own, one drawing on a canvas and one as SVG.
// This is the part they share: reading the rows. `@inglorious/renderer-2d` paints them on
// a canvas and `@inglorious/web` writes them as SVG.
//
// What comes out is runs: neighbouring pixels of the same colour on a row, merged into
// one. A run is one `fillRect` or one `<rect>` instead of one per pixel, and pixel art is
// mostly runs (outlines, fills).
//
// Rejected: rows of palette indices (`[0, 0, 3, 3]`). Numbers of different widths
// misalign the picture and say nothing, where `"..AA.."` reads as the picture it is.

const TRANSPARENT = new Set([".", " "])
const NO_PIXELS = 0

/**
 * Reads pixel art written as text into runs of colour.
 *
 * `.` and spaces are transparent, as is a key the palette maps to `null` (handy for
 * hiding a part in one variant: `{ ...palette, h: null }`). Any other character the
 * palette lacks is an error, so a typo does not go missing silently. Rows may differ in
 * length: the art is as wide as its longest row, and shorter rows end in transparency.
 *
 * @param {readonly string[]} rows - Top row first.
 * @param {Readonly<Record<string, string | null>>} palette - A colour per character,
 *   anything the target understands (a CSS colour, `var(--accent)` in SVG).
 * @returns {{ width: number, height: number, runs: { x: number, y: number, length: number, color: string }[] }}
 *   The size in pixels, and the runs left to right, top to bottom.
 *
 * @example
 * ```js
 * pixelRuns(["AAB", ".A."], { A: "teal", B: "coral" })
 * // { width: 3, height: 2, runs: [
 * //   { x: 0, y: 0, length: 2, color: "teal" },
 * //   { x: 2, y: 0, length: 1, color: "coral" },
 * //   { x: 1, y: 1, length: 1, color: "teal" },
 * // ] }
 * ```
 */
export function pixelRuns(rows, palette) {
  const runs = []
  let width = NO_PIXELS

  rows.forEach((row, y) => {
    // By code point rather than by UTF-16 unit, so any character can be a key.
    const keys = Array.from(row)
    width = Math.max(width, keys.length)

    let run = null
    keys.forEach((key, x) => {
      const color = colorOf(key, palette, x, y)

      if (run && color === run.color) {
        run.length++
        return
      }

      run = color == null ? null : { x, y, length: 1, color }
      if (run) runs.push(run)
    })
  })

  return { width, height: rows.length, runs }
}

function colorOf(key, palette, x, y) {
  if (TRANSPARENT.has(key)) return null

  if (!Object.hasOwn(palette, key)) {
    const known = Object.keys(palette).join(", ")
    throw new Error(
      `Pixel '${key}' at row ${y}, column ${x} (from 0) is not in the palette (${known})`,
    )
  }

  return palette[key]
}
