import type { GameRenderer } from "@inglorious/engine"

/** Draws every entity with a position and a `render`, by layer, through the active camera. */
export function worldRenderer(canvas: HTMLCanvasElement): GameRenderer
