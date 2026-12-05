const DEFAULT_SIZE = 16
const DEFAULT_COLOR = "black"
const DEFAULT_FONT = "sans-serif"
const DEFAULT_TEXT_ALIGN = "left"
const DEFAULT_VALUE = ""
const TOP_BASELINE = "top"
const DEFAULT_POSITION = 0
const MIN_SIZE = 1
const DEFAULT_PARAMS = {
  baseline: TOP_BASELINE,
  color: DEFAULT_COLOR,
  font: DEFAULT_FONT,
  size: DEFAULT_SIZE,
  textAlign: DEFAULT_TEXT_ALIGN,
  value: DEFAULT_VALUE,
}

/**
 * Draws `entity.value`, one line per newline, from its position.
 *
 * With `maxWidth`, lines longer than that wrap at spaces; with `fit` as well, the text
 * shrinks instead, until its longest line fits, but no smaller than `minSize`: the way a
 * title stays on one line whatever language it is in. `weight` makes it bold.
 *
 * @param {object} entity - The entity being drawn.
 * @param {CanvasRenderingContext2D} ctx - The context to draw into.
 */
export function renderText(entity, ctx) {
  const {
    size = DEFAULT_SIZE,
    color = DEFAULT_COLOR,
    font = DEFAULT_FONT,
    weight,
    textAlign = DEFAULT_TEXT_ALIGN,
    baseline = TOP_BASELINE,
    value = DEFAULT_VALUE,
    maxWidth,
    fit = false,
    minSize = MIN_SIZE,
  } = entity

  ctx.save()

  ctx.fillStyle = color
  ctx.textAlign = textAlign
  ctx.textBaseline = baseline

  let fontSize = size
  ctx.font = fontOf(weight, fontSize, font)
  let lines = value.split("\n")
  if (maxWidth && fit) {
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
    if (widest > maxWidth) {
      fontSize = Math.max(minSize, Math.floor((size * maxWidth) / widest))
      ctx.font = fontOf(weight, fontSize, font)
    }
  } else if (maxWidth) {
    lines = wrapLines(ctx, value, maxWidth)
  }

  const lineHeight = entity.lineHeight ?? fontSize
  lines.forEach((line, index) => {
    ctx.fillText(line, DEFAULT_POSITION, lineHeight * index)
  })

  ctx.restore()
}

/**
 * Splits a text into lines no wider than `maxWidth` in the context's current font,
 * breaking at spaces; each `\n` starts a new line, so a blank line starts a paragraph.
 * A single word wider than that stays whole on its own line.
 *
 * @param {CanvasRenderingContext2D} ctx - Measures the words.
 * @param {string} text - What to split.
 * @param {number} maxWidth - The widest a line may be.
 * @returns {string[]} The lines.
 */
export function wrapLines(ctx, text, maxWidth) {
  const lines = []
  for (const paragraph of text.split("\n")) {
    let line = ""
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line)
        line = word
      } else {
        line = next
      }
    }
    lines.push(line)
  }
  return lines
}

function fontOf(weight, size, font) {
  return weight ? `${weight} ${size}px ${font}` : `${size}px ${font}`
}

/**
 * A line of text that says the same thing every frame.
 *
 * Everything is named, because a text line takes five of them and a positional fifth is
 * one that can be dropped without anything going wrong -- a missing line is an empty
 * screen, not an error.
 *
 * @param {object} [params] - What to draw.
 * @param {string} [params.value] - What the line says.
 * @param {number} [params.size] - The font size.
 * @param {string} [params.color] - The colour to draw it in.
 * @param {string} [params.font] - The font family.
 * @param {string} [params.textAlign] - Which edge the line sits on its position.
 * @param {string} [params.baseline] - Which edge of the line sits on its position.
 * @returns {object} A behaviour rendering that line.
 */
export function text(params = {}) {
  const { baseline, color, font, size, textAlign, value } = {
    ...DEFAULT_PARAMS,
    ...params,
  }

  return {
    render: renderText,

    create(entity) {
      entity.value = value
      entity.size = size
      entity.font = font
      entity.textAlign = textAlign
      entity.baseline = baseline
      entity.color = color

      return entity
    },
  }
}
