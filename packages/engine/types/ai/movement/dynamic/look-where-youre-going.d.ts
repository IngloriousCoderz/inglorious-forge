import type { Kinematic, Steering, SteeringOutput } from "../../../index"
import type { AlignOptions } from "./align"

/** Turns to face where it is going. */
export function lookWhereYoureGoing<
  TEntity extends Omit<Kinematic, "position">,
>(
  entity: TEntity,
  dt: number,
  options?: AlignOptions,
): Steering<TEntity, { angularSpeed: number; orientation: number }>

/** The angular acceleration `lookWhereYoureGoing` applies. */
export function lookWhereYoureGoingSteering(
  entity: Omit<Kinematic, "position">,
  options?: AlignOptions,
): SteeringOutput | null
