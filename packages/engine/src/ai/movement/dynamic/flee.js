import { magnitude, setMagnitude, subtract } from "@inglorious/utils/vector.js"

import { integrate } from "./steering.js"

const DEFAULT_MAX_ACCELERATION = 0

/** Accelerates away from the target at `maxAcceleration` (*AI for Games*, "Flee"). */
export function fleeSteering(entity, target) {
  const maxAcceleration = entity.maxAcceleration ?? DEFAULT_MAX_ACCELERATION

  const direction = subtract(entity.position, target.position)

  if (!magnitude(direction)) {
    return null
  }

  return { linear: setMagnitude(direction, maxAcceleration) }
}

export function flee(entity, target, dt) {
  return integrate(entity, fleeSteering(entity, target), dt)
}
