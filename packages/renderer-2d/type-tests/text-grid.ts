import { createParticles } from "@inglorious/engine/behaviors/particles.js"
import {
  bar,
  createTextGrid,
  putBox,
  putText,
} from "@inglorious/utils/data-structures/text-grid.js"

import { drawTextGrid, putParticles } from "../types/text-grid"

declare const ctx: CanvasRenderingContext2D

const LAYOUT = { cellWidth: 16, cellHeight: 24 }
const grid = createTextGrid(50, 25, "#6f7f77")

putBox(grid, 0, 0, 50, 25, { color: "lime", border: "double" })
putText(grid, 25, 1, `[${bar(10, 0.5)}]`, { align: "center" })
drawTextGrid(ctx, grid, LAYOUT)
drawTextGrid(ctx, grid, { ...LAYOUT, font: "20px Menlo", x: 2, y: -1 })
putParticles(grid, createParticles(), LAYOUT, "*+.")

// @ts-expect-error a layout needs the cell's size
drawTextGrid(ctx, grid, { font: "20px Menlo" })
// @ts-expect-error align is left, center or right
putText(grid, 0, 0, "hi", { align: "middle" })
