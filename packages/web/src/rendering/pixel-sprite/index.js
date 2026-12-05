import { pixelRuns } from "@inglorious/utils/data-structures/pixels.js"
import { html, nothing, svg } from "lit-html"

// Pixel art written as text (rows of characters, a palette from characters to colours;
// see `@inglorious/utils/data-structures/pixels.js`), written out as SVG: one `<rect>`
// per run of colour, in a `viewBox` one unit per pixel.
//
// Vector shapes stay sharp at any size, so the icon is sized with CSS like any other
// element, and a colour can be a CSS variable (`var(--accent)`), so the art follows the
// page's theme. `shape-rendering="crispEdges"` keeps neighbouring rectangles from
// showing anti-aliased seams between them.
//
// Sources:
// - MDN, `shape-rendering`: with `crispEdges` "the user agent might turn off
//   anti-aliasing for all lines and curves or possibly just for straight lines which are
//   close to vertical or horizontal", which rectangles are. https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/shape-rendering
// - Lit, "Child expressions": a child is a template made with `html`, "or the svg
//   function, if the expression is inside an <svg> element". So the `<svg>` element is
//   written with `html` and the rectangles inside it with `svg`.
//   https://lit.dev/docs/templates/expressions/#child-expressions
//
// Rejected: painting a canvas and showing it as an `<img>` (a data URL). Its pixels are
// fixed when painted, so it blurs or needs `image-rendering: pixelated` when resized,
// and CSS variables cannot reach its colours.

/**
 * Pixel art as an inline `<svg>`, one unit per pixel. Size it with CSS (`width` or
 * `height`; the `viewBox` keeps the proportions).
 *
 * Decorative unless given a `label`: then it is an image with that accessible name.
 *
 * @param {readonly string[]} rows - Top row first, one character per pixel.
 * @param {Readonly<Record<string, string | null>>} palette - A colour per character:
 *   any CSS colour, or a variable such as `var(--accent)`. `.` and spaces are
 *   transparent, as is a character mapped to `null`.
 * @param {{ class?: string, label?: string }} [options]
 * @returns {import("lit-html").TemplateResult}
 *
 * @example
 * ```js
 * const BIT = ["..AA..", ".APPA.", "..AA.."]
 * const PALETTE = { A: "var(--accent)", P: "#ece8df" }
 *
 * html`<h1>${pixelSprite(BIT, PALETTE, { class: "logo", label: "Bit" })} Depth</h1>`
 * ```
 */
export function pixelSprite(rows, palette, options = {}) {
  const { class: className, label } = options
  const { width, height, runs } = pixelRuns(rows, palette)

  return html`<svg
    class=${className ?? nothing}
    viewBox="0 0 ${width} ${height}"
    shape-rendering="crispEdges"
    role=${label ? "img" : nothing}
    aria-label=${label || nothing}
    aria-hidden=${label ? nothing : "true"}
  >
    ${runs.map(
      ({ x, y, length, color }) =>
        svg`<rect x=${x} y=${y} width=${length} height="1" fill=${color}></rect>`,
    )}
  </svg>`
}
