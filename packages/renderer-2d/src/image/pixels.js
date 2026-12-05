import { pixelRuns } from "@inglorious/utils/data-structures/pixels.js"

import { prerender } from "../crowds/layer.js"

// Pixel art written as text (rows of characters, a palette from characters to colours;
// see `@inglorious/utils/data-structures/pixels.js`), painted on a canvas once and drawn
// as an image from then on.
//
// A sprite is painted on a surface of its own and kept, so drawing it is one `drawImage`
// per frame whatever it shows. A sheet lays several frames side by side, so the sprites
// this renderer already animates -- `renderSprite`, `Sprite.play`, flip flags and all --
// play pixel art too, once the sheet is given to the `Images` under an id.
//
// Sources:
// - MDN, "Optimizing canvas": "Pre-render similar primitives or repeating objects on an
//   offscreen canvas".
//   https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
// - MDN, `imageSmoothingEnabled`: scaled images are smoothed unless it is `false`, which
//   is what the game's `pixelated` flag sets. Without it, art drawn larger than it was
//   painted blurs; painting it at its final `scale` keeps it sharp either way.
//   https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/imageSmoothingEnabled
//
// Rejected: filling the pixels again on every frame, as the AGAIN hackathon game did. A
// 10x20 character is up to 200 `fillRect` calls and as many `fillStyle` changes per frame,
// against one `drawImage`. Also rejected: turning the art into SVG and loading it as an
// image, which is asynchronous and decodes a document to get pixels a few `fillRect`s
// paint directly.

const ORIGIN = 0
const NATIVE = 1
const HALF = 2

/**
 * Paints pixel art on a context, its top left corner at `x, y`: one `fillRect` per run
 * of colour. For painting into a surface of your own, such as a `prerender`ed
 * background; to draw art every frame, make a `pixelSprite` once instead.
 *
 * @param {CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D} ctx
 * @param {readonly string[]} rows - Top row first, one character per pixel.
 * @param {Readonly<Record<string, string | null>>} palette - A CSS colour per character.
 *   `.` and spaces are transparent, as is a character mapped to `null`.
 * @param {number} [x=0]
 * @param {number} [y=0]
 * @param {number} [scale=1] - Canvas pixels per art pixel, a whole number.
 */
export function paintPixels(
  ctx,
  rows,
  palette,
  x = ORIGIN,
  y = ORIGIN,
  scale = NATIVE,
) {
  paintRuns(ctx, pixelRuns(rows, palette).runs, x, y, scale)
}

/**
 * Pixel art painted on a surface of its own, `scale` canvas pixels per art pixel. Keep
 * it (in a module or a closure, not in an entity: the store cannot copy canvases) and
 * draw it with `ctx.drawImage(sprite, x, y)`.
 *
 * @param {readonly string[]} rows - Top row first, one character per pixel.
 * @param {Readonly<Record<string, string | null>>} palette - A CSS colour per character.
 * @param {number} [scale=1] - Canvas pixels per art pixel, a whole number.
 * @returns {OffscreenCanvas | HTMLCanvasElement}
 *
 * @example
 * ```js
 * const heart = pixelSprite([".R.R.", "RRRRR", ".RRR.", "..R.."], { R: "#e04f5f" }, 4)
 *
 * // each frame
 * ctx.drawImage(heart, 10, 10)
 * ```
 */
export function pixelSprite(rows, palette, scale = NATIVE) {
  const { width, height, runs } = pixelRuns(rows, palette)

  return prerender(width * scale, height * scale, (ctx) =>
    paintRuns(ctx, runs, ORIGIN, ORIGIN, scale),
  )
}

/**
 * Several frames of pixel art painted side by side on one surface, frame `i` as tile
 * `i`: a sprite sheet for `renderSprite`. Every tile is as large as the largest frame;
 * a smaller frame stands on the tile's bottom edge, centred, so a frame one row shorter
 * bobs down rather than up.
 *
 * Give the surface to the `Images` under an id, and name that id in the sprite.
 *
 * @param {readonly (readonly string[])[]} frames - Each frame's rows, top row first.
 * @param {Readonly<Record<string, string | null>>} palette - A CSS colour per character.
 * @param {number} [scale=1] - Canvas pixels per art pixel, a whole number.
 * @returns {{ surface: OffscreenCanvas | HTMLCanvasElement, imageSize: [number, number], tileSize: [number, number] }}
 *
 * @example
 * ```js
 * const bit = pixelSheet([IDLE, BLINK], PALETTE, 4)
 *
 * // in the game's `create` or `init`
 * api.getType("Images").set("bit", bit.surface)
 *
 * // the entity
 * sprite: {
 *   image: { id: "bit", imageSize: bit.imageSize, tileSize: bit.tileSize },
 *   frames: { idle: [0, 0, 0, 1] },
 *   state: "idle",
 *   value: 0,
 *   speed: 0.2,
 * }
 * ```
 */
export function pixelSheet(frames, palette, scale = NATIVE) {
  const arts = frames.map((rows) => pixelRuns(rows, palette))
  const tileWidth = Math.max(...arts.map(({ width }) => width))
  const tileHeight = Math.max(...arts.map(({ height }) => height))

  const imageSize = [tileWidth * scale * arts.length, tileHeight * scale]
  const tileSize = [tileWidth * scale, tileHeight * scale]

  const surface = prerender(...imageSize, (ctx) =>
    arts.forEach(({ width, height, runs }, index) => {
      const left = index * tileWidth + Math.floor((tileWidth - width) / HALF)
      const top = tileHeight - height
      paintRuns(ctx, runs, left * scale, top * scale, scale)
    }),
  )

  return { surface, imageSize, tileSize }
}

function paintRuns(ctx, runs, x, y, scale) {
  let color = null

  for (const run of runs) {
    // Set the colour only when it changes: a fill style is parsed every time it is set.
    if (run.color !== color) {
      color = run.color
      ctx.fillStyle = color
    }
    ctx.fillRect(
      x + run.x * scale,
      y + run.y * scale,
      run.length * scale,
      scale,
    )
  }
}
