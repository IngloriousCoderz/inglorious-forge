import { magnitude, setMagnitude, subtract } from "@inglorious/utils/vector.js"

import { integrate } from "./steering.js"

const DEFAULT_MAX_ACCELERATION = 0

/** Accelerates towards the target at `maxAcceleration` (*AI for Games*, "Seek"). */
export function seekSteering(entity, target) {
  const maxAcceleration = entity.maxAcceleration ?? DEFAULT_MAX_ACCELERATION

  const direction = subtract(target.position, entity.position)

  if (!magnitude(direction)) {
    return null
  }

  return { linear: setMagnitude(direction, maxAcceleration) }
}

export function seek(entity, target, dt) {
  return integrate(entity, seekSteering(entity, target), dt)
}
