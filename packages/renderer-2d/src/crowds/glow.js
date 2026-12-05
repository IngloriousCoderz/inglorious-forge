import { createSurface } from "./layer.js"

// A soft halo under a thing, drawn from a sprite made once per colour and size.
//
// A radial gradient built and filled for every glowing thing on every frame costs a
// gradient object and a fill each; a sprite costs one `drawImage`. Drawn with
// `globalCompositeOperation = "lighter"`, overlapping halos add up and brighten where a
// crowd gathers, as light does, instead of the last one covering the others.
//
// Sources:
// - MDN, "Optimizing canvas": "Pre-render similar primitives or repeating objects on an
//   offscreen canvas".
//   https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas
// - MDN, `globalCompositeOperation`: "lighter" is "where both shapes overlap, the color is
//   determined by adding color values".
//   https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/globalCompositeOperation
//
// Rejected: `shadowBlur`, the canvas's built-in glow. It blurs every shape it is set for,
// on every draw, and is one of the slowest things a 2D context does (web.dev, "Improving
// HTML5 Canvas performance": "Avoid shadowBlur", https://web.dev/articles/canvas-performance).
//
// The sprite is painted white and then recoloured with `source-in`, which keeps the
// gradient's alpha and replaces its colour. That way any CSS colour works -- a name,
// `rgb()`, `hsl()` -- where adding an alpha to the colour's own text would only work for
// hex.
//
// Sprites are kept per context, in a WeakMap, so they go when the canvas does: the same
// choice as the tinted frames in `image/image.js`, for the same reason.

const HALF = 2
const OPAQUE = 1
const CENTER = 0
const EDGE = 1
const SKIRT = 0.35 // where the bright heart gives way to the faint skirt
// How the halo fades from its centre to its edge: bright at the heart, a long faint skirt.
const FALLOFF = [
  [CENTER, "rgba(255, 255, 255, 1)"],
  [SKIRT, "rgba(255, 255, 255, 0.375)"],
  [EDGE, "rgba(255, 255, 255, 0)"],
]

const spritesPerContext = new WeakMap()

/**
 * A halo of the given colour and radius on a square surface twice the radius wide,
 * made on first use and kept for the context it is drawn on. Most callers want
 * `drawGlow`; this is for drawing the sprite some other way.
 *
 * The radius is rounded up to whole pixels for the sprite, so radii that only differ by
 * a fraction share one.
 *
 * @param {CanvasRenderingContext2D} ctx - The context it will be drawn on.
 * @param {string} color - Any CSS colour.
 * @param {number} radius - In pixels.
 * @returns {OffscreenCanvas | HTMLCanvasElement}
 */
export function glowSprite(ctx, color, radius) {
  const size = Math.ceil(radius)
  const key = `${color}|${size}`

  let sprites = spritesPerContext.get(ctx)
  if (!sprites) {
    sprites = new Map()
    spritesPerContext.set(ctx, sprites)
  }

  let sprite = sprites.get(key)
  if (!sprite) {
    sprite = paintGlow(color, size)
    sprites.set(key, sprite)
  }

  return sprite
}

/**
 * Draws a halo centred on `x, y` (canvas coordinates: flip `y` for the world, as every
 * renderer does). It does not set the compositing: draw a batch of glows inside
 * `additively`, so they add up where they overlap.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} radius - In pixels.
 * @param {string} color - Any CSS colour.
 * @param {number} [opacity=1] - How bright, from 0 to 1.
 *
 * @example
 * ```js
 * additively(ctx, () => {
 *   for (const cell of cells) drawGlow(ctx, cell.x, -cell.y, 20, "#5eead4", 0.5)
 * })
 * ```
 */
export function drawGlow(ctx, x, y, radius, color, opacity = OPAQUE) {
  const sprite = glowSprite(ctx, color, radius)
  const diameter = radius * HALF

  if (opacity !== OPAQUE) {
    const previous = ctx.globalAlpha
    ctx.globalAlpha = previous * opacity
    ctx.drawImage(sprite, x - radius, y - radius, diameter, diameter)
    ctx.globalAlpha = previous
    return
  }

  ctx.drawImage(sprite, x - radius, y - radius, diameter, diameter)
}

/**
 * Runs `draw` with `globalCompositeOperation` set to `"lighter"`, so what it draws adds
 * light to what is underneath, then puts the context back as it was.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {() => void} draw
 */
export function additively(ctx, draw) {
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  draw()
  ctx.restore()
}

function paintGlow(color, radius) {
  const diameter = radius * HALF
  const surface = createSurface(diameter, diameter)
  const ctx = surface.getContext("2d")

  const gradient = ctx.createRadialGradient(
    radius,
    radius,
    CENTER,
    radius,
    radius,
    radius,
  )
  for (const [offset, stop] of FALLOFF) gradient.addColorStop(offset, stop)
  ctx.fillStyle = gradient
  ctx.fillRect(CENTER, CENTER, diameter, diameter)

  ctx.globalCompositeOperation = "source-in"
  ctx.fillStyle = color
  ctx.fillRect(CENTER, CENTER, diameter, diameter)

  return surface
}
