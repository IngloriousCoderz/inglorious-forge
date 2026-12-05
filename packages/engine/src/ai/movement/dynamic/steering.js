/**
 * Steering as data, after Ian Millington, *AI for Games* (3rd ed., CRC Press,
 * 2019), chapter 3 "Movement": a steering behavior only says how it wants to
 * accelerate, `{ linear, angular }`, and one update applies it. Kept apart, the
 * accelerations of several behaviors can be blended or arbitrated before
 * anything moves ("Combining Steering Behaviors"), which is what flocking needs.
 * https://www.oreilly.com/library/view/ai-for-games/9781351053280/
 *
 * Every dynamic behavior has an `…Steering` function returning that object (or
 * `null`, the book's "no steering", when it has nothing to ask), and the older
 * name (`seek`, `arrive`…) is that steering passed through `integrate`.
 */
import { abs, clamp as clampNumber } from "@inglorious/utils/math/number.js"
import {
  angle,
  clamp,
  magnitude,
  multiply,
  sum,
  zero,
} from "@inglorious/utils/vector.js"

export const DEFAULT_EPSILON = 0.1

const DEFAULT_ANGULAR_SPEED = 0
const DEFAULT_MAX_ACCELERATION = 0
const DEFAULT_MAX_ANGULAR_ACCELERATION = 0
const DEFAULT_MAX_SPEED = 0
const DEFAULT_ORIENTATION = 0
const MIN_SPEED = 0

const HALF = 0.5
const NONE = 0

/**
 * Applies a steering to the entity for `dt` seconds, the book's
 * `Kinematic.update`. The linear part changes velocity (at most `maxSpeed`) and
 * position, and turns the entity where it goes; the angular part changes
 * `angularSpeed` and `orientation`, and wins over the linear turn when both are
 * given. `null` leaves the entity as it is, as when a behavior has arrived.
 */
export function integrate(entity, steering, dt) {
  if (!steering) {
    return entity
  }

  const { linear, angular } = steering
  const result = {}

  if (linear) {
    const maxSpeed = entity.maxSpeed ?? DEFAULT_MAX_SPEED

    let velocity = entity.velocity ?? zero()
    velocity = sum(velocity, multiply(linear, dt))
    velocity = clamp(velocity, MIN_SPEED, maxSpeed)

    result.acceleration = linear
    result.velocity = velocity
    result.position = sum(
      entity.position,
      multiply(velocity, dt),
      multiply(linear, HALF * dt * dt),
    )
    result.orientation = magnitude(velocity)
      ? angle(velocity)
      : (entity.orientation ?? DEFAULT_ORIENTATION)
  }

  if (angular != null) {
    const angularSpeed =
      (entity.angularSpeed ?? DEFAULT_ANGULAR_SPEED) + angular * dt
    const orientation = entity.orientation ?? DEFAULT_ORIENTATION

    result.angularSpeed = angularSpeed
    result.orientation =
      orientation + angularSpeed * dt + angular * HALF * dt * dt
  }

  return result
}

/**
 * Weighted blending (*AI for Games*, "Combining Steering Behaviors"): adds up
 * `[steering, weight]` pairs, then caps the sum at the entity's
 * `maxAcceleration` and `maxAngularAcceleration`. Flocking is separation,
 * cohesion and alignment blended this way. `null` steerings are skipped; all
 * `null` gives `null`.
 *
 * Rejected: normalising the weights to sum to 1, which would let a behavior that
 * asks nothing (a far wall) water down the others.
 */
export function blend(entity, weightedSteerings) {
  let linear = null
  let angular = null

  for (const [steering, weight] of weightedSteerings) {
    if (!steering) continue

    if (steering.linear) {
      const weighted = multiply(steering.linear, weight)
      linear = linear ? sum(linear, weighted) : weighted
    }
    if (steering.angular != null) {
      angular = (angular ?? NONE) + steering.angular * weight
    }
  }

  if (!linear && angular == null) {
    return null
  }

  const result = {}
  if (linear) {
    const maxAcceleration = entity.maxAcceleration ?? DEFAULT_MAX_ACCELERATION
    result.linear = clamp(linear, MIN_SPEED, maxAcceleration)
  }
  if (angular != null) {
    const maxAngularAcceleration =
      entity.maxAngularAcceleration ?? DEFAULT_MAX_ANGULAR_ACCELERATION
    result.angular = clampNumber(
      angular,
      -maxAngularAcceleration,
      maxAngularAcceleration,
    )
  }
  return result
}

/**
 * Priorities (*AI for Games*, "Combining Steering Behaviors"): takes steerings
 * from most to least urgent (usually each a `blend` of a group) and returns the
 * first one asking for more than `epsilon`, so avoiding a wall is not averaged
 * away by the wish to flock. When none does, the last one is returned, as in the
 * book.
 */
export function prioritize(steerings, { epsilon = DEFAULT_EPSILON } = {}) {
  let last = null

  for (const steering of steerings) {
    last = steering
    if (!steering) continue

    const linear = steering.linear ? magnitude(steering.linear) : NONE
    const angular = abs(steering.angular ?? NONE)
    if (linear > epsilon || angular > epsilon) {
      return steering
    }
  }

  return last
}
