import {
  magnitude,
  multiply,
  subtract,
  sum,
  zero,
} from "@inglorious/utils/vector.js"

import { seekSteering } from "./seek.js"
import { integrate } from "./steering.js"

export const DEFAULT_MAX_PREDICTION = 10

/**
 * Seeks where the target will be, predicting at most `maxPrediction` seconds
 * ahead (*AI for Games*, "Pursue and Evade").
 */
export function pursueSteering(
  entity,
  target,
  { maxPrediction = DEFAULT_MAX_PREDICTION } = {},
) {
  const position = predict(entity, target, maxPrediction)
  return position && seekSteering(entity, { ...target, position })
}

export function pursue(entity, target, dt, options) {
  return integrate(entity, pursueSteering(entity, target, options), dt)
}

/** The target's position in the time the entity would take to reach it. */
export function predict(entity, target, maxPrediction) {
  const velocity = entity.velocity ?? zero()

  const distance = magnitude(subtract(target.position, entity.position))

  if (!distance) {
    return null
  }

  const speed = magnitude(velocity)

  let prediction
  if (speed <= distance / maxPrediction) {
    prediction = maxPrediction
  } else {
    prediction = distance / speed
  }

  return sum(target.position, multiply(target.velocity ?? zero(), prediction))
}
