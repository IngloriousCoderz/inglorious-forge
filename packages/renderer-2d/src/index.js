import { rendering } from "./system/rendering-behavior.js"
import { renderingSystem } from "./system/rendering-system.js"

export function createRenderer(canvas) {
  return {
    types: { Renderer: [rendering(canvas)] },
    entities: { renderer: { type: "Renderer" } },
    systems: [renderingSystem(canvas)],
  }
}
