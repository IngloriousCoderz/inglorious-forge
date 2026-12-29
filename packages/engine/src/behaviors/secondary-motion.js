import { clamp } from "@inglorious/utils/math/number.js"

const DEFAULT_STIFFNESS = 100
const DEFAULT_DAMPING = 10
const DEFAULT_MAX_ANGLE = 0.6
const ARM_LENGTH = 10
const AT_REST = 0
const HALF = 0.5
const UNIT_INERTIA = 1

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

      // Solve for the speed halfway through the frame so even a long
      // frame cannot add energy to the spring.
      const halfDt = dt * HALF
      const torque = -ax / ARM_LENGTH - stiffness * angle
      const midSpeed =
        (angularVelocity + halfDt * torque) /
        (UNIT_INERTIA + halfDt * (damping + halfDt * stiffness))

      const nextAngle = angle + midSpeed * dt
      entity.secondary.angle = clamp(nextAngle, -maxAngle, maxAngle)
      entity.secondary.angularVelocity =
        nextAngle === entity.secondary.angle
          ? midSpeed + (midSpeed - angularVelocity)
          : AT_REST
    },
  })
}

function initializeSpring(entity) {
  entity.secondary ??= { angle: AT_REST, angularVelocity: AT_REST }
}
