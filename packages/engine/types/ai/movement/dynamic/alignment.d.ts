import type { Kinematic, SteeringOutput } from "../../../index"

/** Matches the neighbors' average velocity (flocking's alignment; `align` turns to an orientation instead). */
export function alignmentSteering(
  entity: Kinematic,
  neighbors: Pick<Kinematic, "velocity">[],
  options?: { timeToTarget?: number },
): SteeringOutput | null
