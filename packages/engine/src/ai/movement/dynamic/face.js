import { angle, magnitude, subtract } from "@inglorious/utils/vector.js"

import { alignSteering } from "./align.js"
import { integrate } from "./steering.js"

/** Turns to look at the target's position (*AI for Games*, "Face"). */
export function faceSteering(entity, target, options) {
  const direction = subtract(target.position, entity.position)

  if (!magnitude(direction)) {
    return null
  }

  return alignSteering(entity, { orientation: angle(direction) }, options)
}

export function face(entity, target, dt, options) {
  return integrate(entity, faceSteering(entity, target, options), dt)
}
