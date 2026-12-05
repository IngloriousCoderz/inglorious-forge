import type { Kinematic, SteeringOutput } from "../../../index"

/** Seeks the neighbors' center of mass. */
export function cohesionSteering(
  entity: Kinematic,
  neighbors: Pick<Kinematic, "position">[],
): SteeringOutput | null
