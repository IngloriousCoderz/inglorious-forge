import { clamp } from "@inglorious/utils/math/number.js"
import { applySpring } from "@inglorious/utils/physics/spring.js"

const DEFAULT_STIFFNESS = 100
const DEFAULT_DAMPING = 10
const DEFAULT_MAX_ANGLE = 0.6
const ARM_LENGTH = 10
const AT_REST = 0

/**
 * Put after movement. Horizontal acceleration tips an upright part the
 * other way. Rotate just that part by `entity.secondary.angle` on the canvas.
 */
export function secondaryMotion({
  stiffness = DEFAULT_STIFFNESS,
  damping = DEFAULT_DAMPING,
  maxAngle = DEFAULT_MAX_ANGLE,
} = {}) {
  return (type) => ({
    create(entity, payload, api) {
      type.create?.(entity, payload, api)

      initializeSpring(entity)
    },

    update(entity, dt, api) {
      type.update?.(entity, dt, api)

      // DevTools reset restores the configured entity without calling create.
      initializeSpring(entity)
      const [ax = AT_REST] = entity.acceleration ?? []
      const { angle, angularVelocity } = entity.secondary

      const { position: nextAngle, velocity: nextAngularVelocity } =
        applySpring(
          {
            position: angle,
            velocity: angularVelocity,
            acceleration: -ax / ARM_LENGTH,
            stiffness,
            damping,
          },
          dt,
        )

      entity.secondary.angle = clamp(nextAngle, -maxAngle, maxAngle)
      entity.secondary.angularVelocity =
        nextAngle === entity.secondary.angle ? nextAngularVelocity : AT_REST
    },
  })
}

function initializeSpring(entity) {
  entity.secondary ??= { angle: AT_REST, angularVelocity: AT_REST }
}
