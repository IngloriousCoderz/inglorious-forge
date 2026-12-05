import type {
  DynamicMovement,
  Kinematic,
  Steering,
  SteeringOutput,
} from "../../../index"

export const DEFAULT_WANDER_OFFSET: number
export const DEFAULT_WANDER_RADIUS: number

export interface WanderOptions {
  wanderOffset?: number
  wanderRadius?: number
  /** A seeded generator (`createRng`), to keep a simulation deterministic. */
  rng?: { randomBinomial(): number }
}

/** Seeks a random point on a circle `wanderOffset` ahead. */
export function wander<TEntity extends Kinematic>(
  entity: TEntity,
  dt: number,
  options?: WanderOptions,
): Steering<TEntity, DynamicMovement>

/** The acceleration `wander` applies. */
export function wanderSteering(
  entity: Kinematic,
  options?: WanderOptions,
): SteeringOutput | null
