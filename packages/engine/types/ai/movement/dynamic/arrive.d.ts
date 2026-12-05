import type {
  DynamicMovement,
  Kinematic,
  Steering,
  SteeringOutput,
  SteeringTarget,
} from "../../../index"

export const DEFAULT_TARGET_RADIUS: number
export const DEFAULT_SLOW_RADIUS: number
export const DEFAULT_TIME_TO_TARGET: number

/** Accelerates towards the target, slowing within `slowRadius` to stop within `targetRadius`. */
export function arrive<TEntity extends Kinematic>(
  entity: TEntity,
  target: Pick<SteeringTarget, "position">,
  dt: number,
  options?: {
    targetRadius?: number
    slowRadius?: number
    timeToTarget?: number
  },
): Steering<TEntity, DynamicMovement>

/** The acceleration `arrive` applies; `null` within `targetRadius`. */
export function arriveSteering(
  entity: Kinematic,
  target: Pick<SteeringTarget, "position">,
  options?: {
    targetRadius?: number
    slowRadius?: number
    timeToTarget?: number
  },
): SteeringOutput | null
