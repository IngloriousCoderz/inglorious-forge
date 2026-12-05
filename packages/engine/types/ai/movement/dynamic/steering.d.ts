import type { Kinematic, SteeringOutput } from "../../../index"

export const DEFAULT_EPSILON: number

/**
 * Applies a steering for `dt` seconds: the linear part changes `velocity` (at
 * most `maxSpeed`), `position` and `orientation` (where it goes); the angular
 * part changes `angularSpeed` and `orientation`. `null` returns the entity.
 */
export function integrate<TEntity extends Kinematic>(
  entity: TEntity,
  steering: SteeringOutput | null,
  dt: number,
):
  | TEntity
  | {
      acceleration?: Kinematic["position"]
      velocity?: Kinematic["position"]
      position?: Kinematic["position"]
      orientation?: number
      angularSpeed?: number
    }

/** Adds up `[steering, weight]` pairs, capped at `maxAcceleration` and `maxAngularAcceleration`. `null` if all are. */
export function blend(
  entity: Pick<Kinematic, "maxAcceleration" | "maxAngularAcceleration">,
  weightedSteerings: [SteeringOutput | null, number][],
): SteeringOutput | null

/** The first steering asking for more than `epsilon`, most urgent first; else the last. */
export function prioritize(
  steerings: (SteeringOutput | null)[],
  options?: { epsilon?: number },
): SteeringOutput | null
