import type { Kinematic, SteeringOutput } from "../../../index"

export const DEFAULT_THRESHOLD: number
export const DEFAULT_DECAY_COEFFICIENT: number

/** Pushes away from neighbors closer than `threshold`, by `decayCoefficient / distance²`, at most `maxAcceleration` each. */
export function separationSteering(
  entity: Kinematic,
  neighbors: Pick<Kinematic, "position">[],
  options?: { threshold?: number; decayCoefficient?: number },
): SteeringOutput | null
