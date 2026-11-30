/* eslint-disable no-magic-numbers */

const DEFAULT_SIZE = [100, 50]
const NO_DEPTH = 0
const DEFAULT_LABEL_SIZE = 14
const DEFAULT_FONT = "sans-serif"
const DEFAULT_THICKNESS = 1.5
const HALF = 2

// How strongly the button is tinted with its colour: a hint at rest, more under the
// pointer, most while pressed.
const TINT = { rest: 0.15, hovered: 0.35, pressed: 0.55 }

/**
 * A button: a box outlined in its `color` and tinted with it, its label in bold in the
 * middle.
 *
 * The tint says what the button is doing without a second colour to choose: faint at
 * rest, stronger while the pointer is over it (`hovered`, which `button()` keeps), and
 * strongest while it is pressed (`state` `"pressed"`). A `backgroundColor`, when given,
 * is painted underneath, so the button reads on a busy scene too.
 *
 * @param {object} entity - The button being drawn.
 * @param {CanvasRenderingContext2D} ctx - The context to draw into.
 */
export function renderButton(entity, ctx) {
  const {
    size = DEFAULT_SIZE,
    color = "black",
    backgroundColor,
    thickness = DEFAULT_THICKNESS,
    label = "",
    labelColor = color,
    labelSize = DEFAULT_LABEL_SIZE,
    font = DEFAULT_FONT,
  } = entity
  const [width = DEFAULT_SIZE[0], height = DEFAULT_SIZE[1], depth = NO_DEPTH] =
    size ?? []
  const boxHeight = height + depth
  const left = -width / HALF
  const top = -boxHeight / HALF

  ctx.save()

  if (backgroundColor) {
    ctx.fillStyle = backgroundColor
    ctx.fillRect(left, top, width, boxHeight)
  }

  ctx.globalAlpha = tintOf(entity)
  ctx.fillStyle = color
  ctx.fillRect(left, top, width, boxHeight)
  ctx.globalAlpha = 1

  ctx.lineWidth = thickness
  ctx.strokeStyle = color
  ctx.strokeRect(left, top, width, boxHeight)

  if (label) {
    ctx.fillStyle = labelColor
    ctx.font = `bold ${labelSize}px ${font}`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(label, 0, 0)
  }

  ctx.restore()
}

function tintOf({ state, hovered }) {
  if (state === "pressed") return TINT.pressed
  return hovered ? TINT.hovered : TINT.rest
}
