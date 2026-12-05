import type { Kinematic, SteeringOutput } from "../../../index"

export const DEFAULT_LOOKAHEAD: number
export const DEFAULT_AVOID_DISTANCE: number

/** Seeks a point `avoidDistance` inside the arena's wall when a ray `lookahead` long along the velocity would cross it. */
export function avoidWallsSteering(
  entity: Kinematic,
  size: [width: number, depth: number],
  options?: { lookahead?: number; avoidDistance?: number },
): SteeringOutput | null
