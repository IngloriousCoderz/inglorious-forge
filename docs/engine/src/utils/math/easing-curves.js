import { renderText } from "@inglorious/renderer-2d/shapes/text.js"
import * as easing from "@inglorious/utils/math/easing.js"
import { v } from "@inglorious/utils/v.js"

const FAMILIES = [
  "Sine",
  "Quad",
  "Cubic",
  "Quart",
  "Quint",
  "Expo",
  "Circ",
  "Back",
  "Elastic",
  "Bounce",
]
const KINDS = ["easeIn", "easeOut", "easeInOut"]
const EXTRAS = ["linear", "smoothstep", "smootherstep"]

const WIDTH = 800
const HEIGHT = 600
const COLUMNS = 6
const ROWS = 6
const CELL_WIDTH = WIDTH / COLUMNS
const CELL_HEIGHT = HEIGHT / ROWS
const PLOT = 64 // a plot's side, room left round it for its name
const LOW = -0.5 // the plots run from -0.5 to 1.5, for the curves that overshoot
const RANGE = 2
const LOOP = 2.5 // seconds for a dot to run along its curve and wait a little
const RUN = 1.5 // seconds of it running

/**
 * Every easing curve, drawn, with a dot running along each one and a bar beside it
 * moving as an entity eased by that curve would: easings.net's way of showing them.
 * Two families to a row, ease in, ease out and ease in-out each; the last row has
 * linear, smoothstep and smootherstep. The grey lines are 0 and 1.
 */
export default {
  types: {
    Curve: {
      update(entity, dt) {
        entity.time = (entity.time + dt) % LOOP
      },

      render: renderCurve,
    },
  },

  entities: {
    game: {
      size: [WIDTH, HEIGHT],
      backgroundColor: "#f4f4f4",
    },

    ...Object.fromEntries(
      [
        ...FAMILIES.flatMap((family) =>
          KINDS.map((kind) => `${kind}${family}`),
        ),
        ...EXTRAS,
      ].map((name, index) => [name, curve(name, index)]),
    ),
  },
}

/** A curve's entity, in its cell of the grid, counted from the top left. */
function curve(name, index) {
  const column = index % COLUMNS
  const row = Math.floor(index / COLUMNS)
  const left = column * CELL_WIDTH + (CELL_WIDTH - PLOT) / 2
  const bottom = HEIGHT - (row + 1) * CELL_HEIGHT + (CELL_HEIGHT - PLOT) / 2 + 6
  return { type: "Curve", name, time: 0, position: v(left, bottom, 0) }
}

/** The curve from its bottom left corner, canvas `y` growing downwards. */
function renderCurve(entity, ctx) {
  const ease = easing[entity.name]
  const toY = (value) => (-PLOT * (value - LOW)) / RANGE
  const share = Math.min(entity.time / RUN, 1)

  ctx.save()
  ctx.fillStyle = "white"
  ctx.fillRect(0, -PLOT, PLOT, PLOT)
  ctx.strokeStyle = "#ccc"
  ctx.lineWidth = 1
  for (const value of [0, 1]) {
    ctx.beginPath()
    ctx.moveTo(0, toY(value))
    ctx.lineTo(PLOT, toY(value))
    ctx.stroke()
  }

  ctx.strokeStyle = "#e5484d"
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let step = 0; step <= PLOT; step++) {
    const t = step / PLOT
    ctx.lineTo(t * PLOT, toY(ease(t)))
  }
  ctx.stroke()

  ctx.fillStyle = "#e5484d"
  ctx.beginPath()
  ctx.arc(share * PLOT, toY(ease(share)), 3, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillRect(PLOT + 6, toY(ease(share)) - 1, 8, 2)
  ctx.restore()

  ctx.save()
  ctx.translate(PLOT / 2, 4)
  renderText(
    {
      value: entity.name,
      size: 10,
      font: "monospace",
      color: "#555",
      textAlign: "center",
    },
    ctx,
  )
  ctx.restore()
}
