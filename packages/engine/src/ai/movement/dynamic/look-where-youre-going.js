import { angle, magnitude, zero } from "@inglorious/utils/vector.js"

import { alignSteering } from "./align.js"
import { integrate } from "./steering.js"

/** Turns to face where the entity is moving (*AI for Games*, "Looking Where You're Going"). */
export function lookWhereYoureGoingSteering(entity, options) {
  const velocity = entity.velocity ?? zero()

  if (!magnitude(velocity)) {
    return null
  }

  return alignSteering(entity, { orientation: angle(velocity) }, options)
}

export function lookWhereYoureGoing(entity, dt, options) {
  return integrate(entity, lookWhereYoureGoingSteering(entity, options), dt)
}
