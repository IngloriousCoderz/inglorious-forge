import { magnitude, setMagnitude, subtract } from "@inglorious/utils/vector.js"

import { matchVelocitySteering } from "./match-velocity.js"
import { integrate } from "./steering.js"

export const DEFAULT_TARGET_RADIUS = 1
export const DEFAULT_SLOW_RADIUS = 100
export const DEFAULT_TIME_TO_TARGET = 0.1

const DEFAULT_MAX_SPEED = 0

/**
 * Seeks the target at full speed, slowing down within `slowRadius` and asking
 * nothing within `targetRadius` (*AI for Games*, "Arrive").
 */
export function arriveSteering(
  entity,
  target,
  {
    targetRadius = DEFAULT_TARGET_RADIUS,
    slowRadius = DEFAULT_SLOW_RADIUS,
    timeToTarget = DEFAULT_TIME_TO_TARGET,
  } = {},
) {
  const maxSpeed = entity.maxSpeed ?? DEFAULT_MAX_SPEED

  const direction = subtract(target.position, entity.position)
  const distance = magnitude(direction)

  if (distance < targetRadius) {
    return null
  }

  let speed
  if (distance > slowRadius) {
    speed = maxSpeed
  } else {
    speed = (distance * maxSpeed) / slowRadius
  }
  const velocity = setMagnitude(direction, speed)

  return matchVelocitySteering(entity, { velocity }, { timeToTarget })
}

export function arrive(entity, target, dt, options) {
  return integrate(entity, arriveSteering(entity, target, options), dt)
}
