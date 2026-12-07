import { rendering } from "./system/rendering-behavior.js"
import { worldRenderer } from "./system/world-renderer.js"

export function createRenderer(canvas) {
  return {
    types: { Renderer: [rendering(canvas)] },
    entities: { renderer: { type: "Renderer" } },
    renderers: [worldRenderer(canvas)],
  }
}
