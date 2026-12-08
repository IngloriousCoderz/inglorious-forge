/* eslint-disable no-magic-numbers */

import { wrapLines } from "../shapes/text.js"

const DEFAULT_SIZE = [520, 240]
const NO_DEPTH = 0
const DEFAULT_BUTTON_SIZE = [220, 38]
const DEFAULT_PADDING = 28
const DEFAULT_GAP = 12
const DEFAULT_TITLE_SIZE = 24
const DEFAULT_TEXT_SIZE = 15
const LINE_HEIGHT = 1.45 // lines of text, in sizes of the text
const DEFAULT_FONT = "sans-serif"
const DEFAULT_THICKNESS = 1.5
const HALF = 2

/**
 * Where a card's panel and buttons go, from the card's position, in canvas
 * coordinates (y grows downwards): the panel is `size` big, its `buttons` (one if not
 * said) at the bottom, side by side, or stacked as wide as the panel's inside when
 * the card is a menu (`stack`). A `column` (`{ x, y, width }`) stacks them that wide
 * instead, centred on its point, for buttons that go somewhere other than the bottom
 * (a title screen's, under its title).
 *
 * @param {object} card - The card: `size`, `buttons`, `stack`, `column`, and
 *   optionally `buttonSize`, `padding` (from the panel's edge to the buttons) and
 *   `gap` (between buttons).
 * @returns {{ left: number, top: number, width: number, height: number, buttons: { x: number, y: number, width: number, height: number }[] }}
 *   The panel's box and each button's, by their top left corners.
 */
export function cardLayout({
  size = DEFAULT_SIZE,
  buttons = 1,
  stack = false,
  column,
  buttonSize = DEFAULT_BUTTON_SIZE,
  padding = DEFAULT_PADDING,
  gap = DEFAULT_GAP,
}) {
  const [width, height] = boxOf(size)
  const [buttonWidth, buttonHeight] = buttonSize
  const top = -height / HALF
  const stacked = buttons * (buttonHeight + gap) - gap
  const bottom = column ? column.y + stacked / HALF : top + height - padding
  const middle = column ? column.x : 0
  const stackWidth = column ? column.width : width - 2 * padding
  const row = buttons * (buttonWidth + gap) - gap

  return {
    left: -width / HALF,
    top,
    width,
    height,
    buttons: Array.from({ length: buttons }, (_, index) =>
      stack || column
        ? {
            x: middle - stackWidth / HALF,
            y: bottom - (buttons - index) * (buttonHeight + gap) + gap,
            width: stackWidth,
            height: buttonHeight,
          }
        : {
            x: -row / HALF + index * (buttonWidth + gap),
            y: bottom - buttonHeight,
            width: buttonWidth,
            height: buttonHeight,
          },
    ),
  }
}

/**
 * A card's buttons, as entities placed on it (`cardLayout`), one layer above it,
 * each with `hitbox` and `touch` collisions so the mouse and a finger press it. Give
 * their type `button()` and `pressable()` from the engine: pressing one notifies its
 * `event`, with its `payload` if it has one.
 *
 * @param {object} card - The card, with its `position` and `layer` as well.
 * @param {{ id: string, event: string, payload?: unknown }[]} buttons - What each
 *   button is; anything else in it (a `label`...) is kept.
 * @param {string} [type] - The buttons' type. Defaults to `"Button"`.
 * @returns {object[]} The buttons' entities.
 */
export function cardButtons(card, buttons, type = "Button") {
  const { buttons: places } = cardLayout({ ...card, buttons: buttons.length })
  const [x, , z] = card.position
  const layer = (card.layer ?? 0) + 1
  return buttons.map((button, index) => {
    const place = places[index]
    return {
      type,
      ...button,
      layer,
      position: [
        x + place.x + place.width / HALF,
        0,
        z - (place.y + place.height / HALF),
      ],
      size: [place.width, 0, place.height],
      collisions: {
        hitbox: { shape: "rectangle" },
        touch: { shape: "rectangle" },
      },
    }
  })
}

/**
 * The collisions of a veil over a scene of `[width, depth]`, for an entity in its
 * middle: while a card is up, a veil one layer below its buttons catches the
 * pointer, so a click off the buttons lands on it and not on the scene (no
 * `scenePress`).
 *
 * @param {readonly number[]} size - The scene's width and depth.
 * @returns {{ hitbox: object, touch: object }} The veil's `collisions`.
 */
export function veilOver([width, depth]) {
  const veil = { shape: "rectangle", size: [width, 0, depth] }
  return { hitbox: veil, touch: veil }
}

/**
 * A card: a panel filled with its `backgroundColor` and outlined in its `color`, its
 * `title` in bold at the top and its `text` wrapped below, as wide as the panel's
 * inside, a blank line between paragraphs. Its buttons are entities of their own
 * (`cardButtons`), drawn above it.
 *
 * @param {object} entity - The card being drawn.
 * @param {CanvasRenderingContext2D} ctx - The context to draw into.
 */
export function renderCard(entity, ctx) {
  const {
    color = "black",
    backgroundColor = "white",
    thickness = DEFAULT_THICKNESS,
    title = "",
    text = "",
    titleSize = DEFAULT_TITLE_SIZE,
    textSize = DEFAULT_TEXT_SIZE,
    textColor = color,
    font = DEFAULT_FONT,
    padding = DEFAULT_PADDING,
  } = entity
  const { left, top, width, height } = cardLayout(entity)
  const inside = width - 2 * padding

  ctx.save()
  ctx.fillStyle = backgroundColor
  ctx.fillRect(left, top, width, height)
  ctx.lineWidth = thickness
  ctx.strokeStyle = color
  ctx.strokeRect(left, top, width, height)

  ctx.textAlign = "center"
  ctx.textBaseline = "top"
  let y = top + padding
  if (title) {
    ctx.fillStyle = color
    ctx.font = `bold ${titleSize}px ${font}`
    ctx.fillText(title, 0, y, inside)
    y += titleSize * LINE_HEIGHT + padding / HALF
  }

  if (text) {
    ctx.fillStyle = textColor
    ctx.font = `${textSize}px ${font}`
    ctx.textAlign = "left"
    for (const line of wrapLines(ctx, text, inside)) {
      ctx.fillText(line, left + padding, y)
      y += textSize * LINE_HEIGHT
    }
  }

  ctx.restore()
}

function boxOf(size) {
  const [width = DEFAULT_SIZE[0], height = DEFAULT_SIZE[1], depth = NO_DEPTH] =
    size ?? []
  return [width, height + depth]
}
