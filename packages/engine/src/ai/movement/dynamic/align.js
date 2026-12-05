import { abs, clamp } from "@inglorious/utils/math/number.js"
import { toRange } from "@inglorious/utils/math/trigonometry.js"

import { integrate } from "./steering.js"

export const DEFAULT_TARGET_RADIUS = 0.1
export const DEFAULT_SLOW_RADIUS = 0.1
export const DEFAULT_TIME_TO_TARGET = 0.1

const DEFAULT_MAX_ANGULAR_ACCELERATION = 0
const DEFAULT_MAX_ANGULAR_SPEED = 0

const DEFAULT_ANGULAR_SPEED = 0
const DEFAULT_ORIENTATION = 0

/**
 * Turns towards the target's orientation, slowing within `slowRadius` and asking
 * nothing within `targetRadius` (radians; *AI for Games*, "Align").
 */
export function alignSteering(
  entity,
  target,
  {
    targetRadius = DEFAULT_TARGET_RADIUS,
    slowRadius = DEFAULT_SLOW_RADIUS,
    timeToTarget = DEFAULT_TIME_TO_TARGET,
  } = {},
) {
  const maxAngularAcceleration =
    entity.maxAngularAcceleration ?? DEFAULT_MAX_ANGULAR_ACCELERATION
  const maxAngularSpeed = entity.maxAngularSpeed ?? DEFAULT_MAX_ANGULAR_SPEED

  const angularSpeed = entity.angularSpeed ?? DEFAULT_ANGULAR_SPEED
  const orientation = entity.orientation ?? DEFAULT_ORIENTATION

  const direction = toRange(target.orientation - orientation)
  const distance = abs(direction)

  if (distance < targetRadius) {
    return null
  }

  let targetAngularSpeed
  if (distance > slowRadius) {
    targetAngularSpeed = maxAngularSpeed
  } else {
    targetAngularSpeed = (distance * maxAngularSpeed) / slowRadius
  }
  targetAngularSpeed *= direction / distance

  const angular = clamp(
    (targetAngularSpeed - angularSpeed) / timeToTarget,
    -maxAngularAcceleration,
    maxAngularAcceleration,
  )

  return { angular }
}

export function align(entity, target, dt, options) {
  return integrate(entity, alignSteering(entity, target, options), dt)
}
