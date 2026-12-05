import type {
  DynamicMovement,
  Kinematic,
  Steering,
  SteeringOutput,
  SteeringTarget,
} from "../../../index"

export const DEFAULT_MAX_PREDICTION: number

/** Seeks where the target will be, up to `maxPrediction` seconds ahead. */
export function pursue<TEntity extends Kinematic>(
  entity: TEntity,
  target: Required<Pick<SteeringTarget, "position" | "velocity">>,
  dt: number,
  options?: { maxPrediction?: number },
): Steering<TEntity, DynamicMovement>

/** The acceleration `pursue` applies. */
export function pursueSteering(
  entity: Kinematic,
  target: Pick<SteeringTarget, "position" | "velocity">,
  options?: { maxPrediction?: number },
): SteeringOutput | null

/** Where the target will be when the entity, at its speed, could reach it: at most `maxPrediction` seconds ahead. `null` when they are in the same place. */
export function predict(
  entity: Kinematic,
  target: Pick<SteeringTarget, "position" | "velocity">,
  maxPrediction: number,
): import("@inglorious/utils/vector.js").Vector3 | null
