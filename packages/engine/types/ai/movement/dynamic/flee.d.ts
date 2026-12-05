import type {
  DynamicMovement,
  Kinematic,
  Steering,
  SteeringOutput,
  SteeringTarget,
} from "../../../index"

/** Accelerates away from the target at `maxAcceleration`. */
export function flee<TEntity extends Kinematic>(
  entity: TEntity,
  target: Pick<SteeringTarget, "position">,
  dt: number,
): Steering<TEntity, DynamicMovement>

/** The acceleration `flee` applies: `maxAcceleration` away from the target. */
export function fleeSteering(
  entity: Kinematic,
  target: Pick<SteeringTarget, "position">,
): SteeringOutput | null
