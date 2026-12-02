import type { Vector3 } from "@inglorious/utils/vector.js"

import type { Decorator, Entity, Handler } from "../../index"

export interface SceneDragEntity extends Entity {
  /** Where the pointer is; null once a finger lifts. */
  pointer?: Vector3 | null
  /** Whether a drag is under way. */
  dragging?: boolean
}

/**
 * Dragging across the scene with a mouse or the first finger; each move while
 * dragging calls the type's `sceneDrag(entity, { from, to }, api)`.
 */
export function sceneDrag(): Decorator<{
  create: Handler<SceneDragEntity, unknown>
  scenePress: Handler<SceneDragEntity, Vector3>
  mouseMove: Handler<SceneDragEntity, Vector3>
  mouseUp: Handler<SceneDragEntity, Vector3>
  sceneTouchStart: Handler<SceneDragEntity, Vector3>
  touchMove: Handler<SceneDragEntity, { index: number; position: Vector3 }>
  touchEnd: Handler<SceneDragEntity, { index: number }>
}>
