import type {
  DynamicMovement,
  Kinematic,
  Steering,
  SteeringOutput,
  SteeringTarget,
} from "../../../index"

/** Accelerates towards the target at `maxAcceleration`. */
export function seek<TEntity extends Kinematic>(
  entity: TEntity,
  target: Pick<SteeringTarget, "position">,
  dt: number,
): Steering<TEntity, DynamicMovement>

/** The acceleration `seek` applies: `maxAcceleration` towards the target. */
export function seekSteering(
  entity: Kinematic,
  target: Pick<SteeringTarget, "position">,
): SteeringOutput | null
