import type { Vector3 } from "@inglorious/utils/vector.js"

/** Rotates local acceleration into world space, caps it and applies friction. */
export function tankMove(
  entity: {
    position: Vector3
    velocity?: Vector3
    acceleration?: Vector3
    maxAcceleration?: number
    maxSpeed?: number
    friction?: number
    orientation?: number
  },
  dt: number,
): {
  acceleration: Vector3
  velocity: Vector3
  position: Vector3
  orientation: number
}
