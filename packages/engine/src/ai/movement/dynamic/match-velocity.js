import { clamp, divide, subtract, zero } from "@inglorious/utils/vector.js"

import { integrate } from "./steering.js"

export const DEFAULT_TIME_TO_TARGET = 0.1

const DEFAULT_MAX_ACCELERATION = 0

const MIN_ACCELERATION = 0

/**
 * Accelerates to reach the target's velocity in `timeToTarget` seconds, at most
 * `maxAcceleration` (*AI for Games*, "Velocity Matching").
 */
export function matchVelocitySteering(
  entity,
  target,
  { timeToTarget = DEFAULT_TIME_TO_TARGET } = {},
) {
  const maxAcceleration = entity.maxAcceleration ?? DEFAULT_MAX_ACCELERATION

  const velocity = entity.velocity ?? zero()
  const velocityDelta = subtract(target.velocity, velocity)

  const linear = clamp(
    divide(velocityDelta, timeToTarget),
    MIN_ACCELERATION,
    maxAcceleration,
  )

  return { linear }
}

export function matchVelocity(entity, target, dt, options) {
  return integrate(entity, matchVelocitySteering(entity, target, options), dt)
}
