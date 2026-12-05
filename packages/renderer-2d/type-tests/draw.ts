import { type BatchStyle, circle, drawBatched } from "../types/crowds/batch"
import { additively, drawGlow, glowSprite } from "../types/crowds/glow"
import { prerender } from "../types/crowds/layer"

declare const ctx: CanvasRenderingContext2D

interface Cell {
  x: number
  y: number
  radius: number
  healthy: boolean
}
declare const cells: Cell[]

const HEALTHY: BatchStyle = {
  fill: "#0d2f33",
  stroke: "#5eead4",
  lineWidth: 1.6,
}
const WOUNDED: BatchStyle = { ...HEALTHY, alpha: 0.5, dash: [2, 2] }

drawBatched(
  ctx,
  cells,
  (cell) => (cell.healthy ? HEALTHY : WOUNDED),
  (ctx, cell) => circle(ctx, cell.x, -cell.y, cell.radius),
)

declare const x: Float32Array
drawBatched(
  ctx,
  x.length,
  (index) => (index % 2 ? HEALTHY : null),
  (ctx, index) => circle(ctx, x[index], 0, 2),
)

// @ts-expect-error: a style's fill is a canvas style, not a number
const NUMBERED: BatchStyle = { fill: 3 }
drawBatched(
  ctx,
  cells,
  () => NUMBERED,
  () => {},
)

const background = prerender(800, 600, (layer) => {
  layer.fillStyle = "#03080d"
  layer.fillRect(0, 0, 800, 600)
})
ctx.drawImage(background, 0, 0)

additively(ctx, () => {
  for (const cell of cells) drawGlow(ctx, cell.x, -cell.y, 20, "teal", 0.5)
})
ctx.drawImage(glowSprite(ctx, "teal", 20), 0, 0)
