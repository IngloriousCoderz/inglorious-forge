import { randomBinomial } from "@inglorious/utils/math/rng.js"
import { createVector, sum } from "@inglorious/utils/vector.js"

import { seekSteering } from "./seek.js"
import { integrate } from "./steering.js"

export const DEFAULT_WANDER_OFFSET = 100
export const DEFAULT_WANDER_RADIUS = 100

const DEFAULT_MAX_ANGULAR_SPEED = 0

const DEFAULT_ORIENTATION = 0

/**
 * Seeks a point on a circle `wanderRadius` wide, `wanderOffset` ahead, moved a
 * little at random each frame (*AI for Games*, "Wander"). Pass a seeded `rng`
 * (`createRng` from `@inglorious/utils/math/rng.js`) to keep a simulation
 * deterministic.
 */
export function wanderSteering(
  entity,
  {
    wanderOffset = DEFAULT_WANDER_OFFSET,
    wanderRadius = DEFAULT_WANDER_RADIUS,
    rng,
  } = {},
) {
  const maxAngularSpeed = entity.maxAngularSpeed ?? DEFAULT_MAX_ANGULAR_SPEED
  const binomial = rng ? rng.randomBinomial() : randomBinomial()

  let orientation = entity.orientation ?? DEFAULT_ORIENTATION

  let position = sum(entity.position, createVector(wanderOffset, orientation))

  orientation += binomial * maxAngularSpeed
  position = sum(position, createVector(wanderRadius, orientation))

  return seekSteering(entity, { position })
}

export function wander(entity, dt, options) {
  return integrate(entity, wanderSteering(entity, options), dt)
}
