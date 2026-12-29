import type { Decorator, Entity, Handler, UpdateHandler } from "../index"

export interface SecondaryMotionParams {
  /** Restoring force per radian. Defaults to 100. */
  stiffness?: number
  /** Resistance to angular velocity. Defaults to 10. */
  damping?: number
  /** Maximum tilt in either direction, in radians. Defaults to 0.6. */
  maxAngle?: number
}

export interface SecondaryMotionEntity extends Entity {
  secondary: {
    /** Clockwise from upright, in radians. */
    angle: number
    /** Radians per second. */
    angularVelocity: number
  }
}

/** Put after movement to let a sprite part lag behind horizontal acceleration. */
export function secondaryMotion(params?: SecondaryMotionParams): Decorator<{
  create: Handler<SecondaryMotionEntity, unknown>
  update: UpdateHandler<SecondaryMotionEntity>
}>
