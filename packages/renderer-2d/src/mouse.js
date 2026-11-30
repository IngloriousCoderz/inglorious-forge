/* eslint-disable no-magic-numbers */

const CROSSHAIR = "crosshair"
const ARROW = "arrow"
const HAND = "hand"

/**
 * Draws the pointer, as whatever kind of pointer it currently is.
 *
 * A crosshair unless told otherwise, because that is what it has always drawn and games
 * already out there are pointing with it. An arrow for games with things to point at,
 * and a hand for when it is over one of them -- which the game says by writing
 * `cursor` on its mouse, rather than the renderer going looking for what is underneath.
 *
 * @param {object} entity - The mouse being drawn.
 * @param {CanvasRenderingContext2D} ctx - The context to draw into.
 */
export function renderMouse(entity, ctx) {
  const {
    cursor = CROSSHAIR,
    color = "black",
    outlineColor = "black",
    thickness = 1,
    orientation = 0,
  } = entity

  ctx.save()

  ctx.fillStyle = color
  ctx.strokeStyle = cursor === CROSSHAIR ? color : outlineColor
  ctx.lineWidth = thickness
  ctx.lineJoin = "round"

  ctx.rotate(-orientation)

  cursors[cursor]?.(ctx)

  ctx.restore()
}

/**
 * Shows the pointer as the system's own cursor instead of drawing one.
 *
 * The same `cursor` the game writes on its mouse (`"arrow"`, `"hand"`, `"crosshair"`),
 * set on the canvas rather than painted on it. The system cursor moves as soon as the
 * hand does, while a drawn one trails a frame behind, and it is the size and shape the
 * player chose for their computer. Use it in place of `renderMouse`, on a canvas whose
 * stylesheet does not hide the cursor.
 *
 * @param {object} entity - The mouse.
 * @param {CanvasRenderingContext2D} ctx - The context of the canvas to set it on.
 */
export function renderSystemCursor(entity, ctx) {
  const style = ctx.canvas?.style
  if (!style) return

  const cursor = SYSTEM_CURSORS[entity.cursor ?? ARROW] ?? ""
  if (style.cursor !== cursor) style.cursor = cursor
}

const SYSTEM_CURSORS = {
  [CROSSHAIR]: "crosshair",
  [ARROW]: "",
  [HAND]: "pointer",
}

const cursors = {
  [CROSSHAIR]: drawCrosshair,
  [ARROW]: drawArrow,
  [HAND]: drawHand,
}

/** Four ticks with a gap in each, and a dot in the middle. */
function drawCrosshair(ctx) {
  ctx.beginPath()
  ctx.moveTo(-6, 0)
  ctx.lineTo(-3, 0)
  ctx.stroke()

  ctx.moveTo(4, 0)
  ctx.lineTo(7, 0)
  ctx.stroke()

  ctx.moveTo(0, -6)
  ctx.lineTo(0, -3)
  ctx.stroke()

  ctx.moveTo(0, 4)
  ctx.lineTo(0, 7)
  ctx.stroke()
  ctx.closePath()

  ctx.beginPath()
  ctx.fillRect(0, 0, 1, 1)
  ctx.closePath()
}

/**
 * The everyday pointer, tip at the top-left where the finger is.
 *
 * Drawn pointing up and to the left on the canvas, which is up and to the left in the
 * world as well: the renderer flips both vertical axes together, so a shape that leans
 * one way on the canvas leans the same way in the game.
 */
function drawArrow(ctx) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, 15)
  ctx.lineTo(3.8, 11.4)
  ctx.lineTo(5.6, 16.4)
  ctx.lineTo(7.4, 15.6)
  ctx.lineTo(5.6, 10.7)
  ctx.lineTo(9.2, 10.7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}

/**
 * A hand with its finger out, for when there is something to press.
 *
 * One polygon rather than a handful of boxes, so the whole of it is filled and outlined
 * in one go: finger up, thumb out to the left, two knuckles suggested on the right for
 * the fingers curled underneath.
 */
function drawHand(ctx) {
  ctx.beginPath()
  ctx.moveTo(3.5, 0)
  ctx.lineTo(6, 0)
  ctx.lineTo(6, 6)
  ctx.lineTo(10.3, 6)
  ctx.lineTo(10.3, 7.2)
  ctx.lineTo(12.6, 7.2)
  ctx.lineTo(12.6, 13.5)
  ctx.lineTo(9.4, 14.5)
  ctx.lineTo(3.5, 14.5)
  ctx.lineTo(2.8, 14)
  ctx.lineTo(2.8, 13.5)
  ctx.lineTo(0.3, 8.8)
  ctx.lineTo(1.2, 8.8)
  ctx.lineTo(3.5, 7.2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
}
