import {
  sceneDrag,
  type SceneDragEntity,
} from "../types/behaviors/input/scene-drag"

export const drag = sceneDrag()

export const brush: SceneDragEntity = {
  id: "brush",
  type: "Brush",
  pointer: null,
  dragging: false,
}
