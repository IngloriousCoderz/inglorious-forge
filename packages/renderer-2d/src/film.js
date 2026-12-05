import {
  filmBlack,
  pushZoom,
  shownShot,
  titleCardOpacity,
} from "@inglorious/engine/behaviors/film.js"

import { isReady } from "./image/image.js"

// How the film grammar of `@inglorious/engine/behaviors/film.js` is drawn: a shot filling
// its frame and pushing in, the dip to black, and title cards.
//
// A shot covers its frame the way CSS `object-fit: cover` does, scaled up until no edge
// shows and cropped, with `focus` doing what `object-position` does: the point of the
// picture at that fraction of its width and height sits at the same fraction of the frame
// (MDN, "object-fit": https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/object-fit,
// "object-position": https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/object-position).
// The push-in zooms on that same point, so it stays where it is while the rest closes in:
// a backdrop whose floor must stay under the characters' feet focuses on the floor.
//
// Rejected: fitting the picture inside the frame (`contain`). It leaves bars, and the
// push-in would grow them into view before it filled them.
//
// The picture is clipped to the frame, so a frame smaller than the game (a band above a
// card panel) does not spill (MDN, "CanvasRenderingContext2D: clip()":
// https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/clip).
//
// The dip to black is the shot drawn less opaque over black, not a black rectangle drawn
// over the shot: the same pixels, one fill fewer.

const ORIGIN = 0
const WHOLE = 1
const HALF = 2
const BLACK = "black"
const MIDDLE = 0.5
const CENTRE = [MIDDLE, MIDDLE]

const DEFAULT_TITLE_SIZE = 48
const DEFAULT_FONT = "sans-serif"
const DEFAULT_WEIGHT = "bold"
const DEFAULT_COLOR = "white"
// A translucent band behind the text, so it reads over busy art.
const DEFAULT_SHADE = "rgba(0, 0, 0, 0.6)"
const SUBTITLE_SHARE = 0.4 // the subtitle's size, as a share of the title's
const LINE_GAP = 0.5 // between title and subtitle, as a share of the subtitle's size
const BAND_PADDING = 0.5 // above and below the text, as a share of the title's size

/**
 * Draws a film entity (`createFilm` in `@inglorious/engine/behaviors/film.js`): black,
 * then the shot on screen over it, pushing in, as visible as the cut allows. The frame
 * has its bottom left corner on the entity's position and is `size` wide and high, the
 * whole game when the entity has no size. A shot is an image id among the `Images`; one
 * not loaded yet shows as black.
 *
 * @param {Object} entity - A film entity.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} api
 *
 * @example
 * ```js
 * types: { Film: [{ render: renderFilm }, film(), { lifeStart(entity) { cut(entity, "bedroom") } }] }
 * ```
 */
export function renderFilm(entity, ctx, api) {
  const [width, height] = entity.size ?? api.getEntity("game").size

  ctx.fillStyle = BLACK
  ctx.fillRect(ORIGIN, -height, width, height)

  const black = filmBlack(entity)
  if (black >= WHOLE) return

  const { shot, time } = shownShot(entity)
  if (shot === null) return

  const image = api.getType("Images").get(shot)
  if (!isReady(image)) return

  ctx.save()
  ctx.globalAlpha *= WHOLE - black
  drawShot(ctx, image, width, height, pushZoom(entity, time), entity.focus)
  ctx.restore()
}

/**
 * Draws a picture covering a frame of `width` by `height` whose bottom left corner is at
 * the origin (so the frame spans `-height` to 0 on the canvas), zoomed by `zoom` on the
 * point `focus` and clipped to the frame. `renderFilm` calls it; call it directly for a
 * shot drawn some other way.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {CanvasImageSource} image - Its natural size is used, or `width` and `height`
 *   for a canvas.
 * @param {number} width
 * @param {number} height
 * @param {number} [zoom=1] - 1 covers the frame exactly; more crops in.
 * @param {number[]} [focus=[0.5, 0.5]] - The point that stays put, as fractions of the
 *   frame from its bottom left corner, y up: `[0.5, 0.2]` is low in the middle.
 */
export function drawShot(ctx, image, width, height, zoom = WHOLE, focus) {
  const [focusX, focusY] = focus ?? CENTRE
  const imageWidth = image.naturalWidth || image.width
  const imageHeight = image.naturalHeight || image.height
  const cover = Math.max(width / imageWidth, height / imageHeight)
  const drawWidth = imageWidth * cover
  const drawHeight = imageHeight * cover

  // Canvas y grows downwards, so the frame's top is at -height and a fraction up the
  // frame is negative.
  const pivotX = width * focusX
  const pivotY = -height * focusY
  const left = (width - drawWidth) * focusX
  const top = -height + (height - drawHeight) * (WHOLE - focusY)

  ctx.save()
  ctx.beginPath()
  ctx.rect(ORIGIN, -height, width, height)
  ctx.clip()

  ctx.translate(pivotX, pivotY)
  ctx.scale(zoom, zoom)
  ctx.translate(-pivotX, -pivotY)
  ctx.drawImage(
    image,
    ORIGIN,
    ORIGIN,
    imageWidth,
    imageHeight,
    left,
    top,
    drawWidth,
    drawHeight,
  )
  ctx.restore()
}

/**
 * Draws a title card entity (`createTitleCard` in `@inglorious/engine/behaviors/film.js`)
 * while it shows: the title centred on the entity's position, the subtitle smaller under
 * it in the regular weight, over a band of `shade` across the game's width, all fading as the card does.
 *
 * Its look comes from the entity: `size` is the title's font size (48 by default, the
 * subtitle 40% of it, as for `renderText`), `font` ("sans-serif"), `weight` ("bold"),
 * `color` ("white") and `shade` (translucent black; `null` for no band). A card with
 * more to it -- rules typing out, a glow -- is the game's own render reading
 * `titleCardOpacity`.
 *
 * @param {Object} entity - A title card entity.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} api
 */
export function renderTitleCard(entity, ctx, api) {
  const opacity = titleCardOpacity(entity)
  if (!opacity) return

  const {
    title,
    subtitle,
    position,
    size = DEFAULT_TITLE_SIZE,
    font = DEFAULT_FONT,
    weight = DEFAULT_WEIGHT,
    color = DEFAULT_COLOR,
    shade = DEFAULT_SHADE,
  } = entity
  const [gameWidth] = api.getEntity("game").size
  const [x] = position

  const subtitleSize = size * SUBTITLE_SHARE
  const textHeight = subtitle
    ? size + subtitleSize * LINE_GAP + subtitleSize
    : size
  const textTop = -textHeight / HALF

  ctx.save()
  ctx.globalAlpha *= opacity

  if (shade) {
    const padding = size * BAND_PADDING
    ctx.fillStyle = shade
    // From the left edge of the game to its right, wherever the card is centred.
    ctx.fillRect(-x, textTop - padding, gameWidth, textHeight + padding * HALF)
  }

  ctx.fillStyle = color
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"

  ctx.font = `${weight} ${size}px ${font}`
  ctx.fillText(title, ORIGIN, textTop + size / HALF)

  if (subtitle) {
    ctx.font = `${subtitleSize}px ${font}`
    ctx.fillText(subtitle, ORIGIN, -textTop - subtitleSize / HALF)
  }

  ctx.restore()
}
