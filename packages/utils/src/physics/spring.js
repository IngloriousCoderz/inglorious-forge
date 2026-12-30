const HALF = 0.5
const UNIT_MASS = 1

/**
 * Advances a damped spring whose rest position is zero.
 * @param {Object} params
 * @param {number} params.position - Displacement from rest.
 * @param {number} params.velocity - Current velocity.
 * @param {number} params.acceleration - External acceleration over the step.
 * @param {number} params.stiffness - Restoring force per unit of displacement.
 * @param {number} params.damping - Resistance per unit of velocity.
 * @param {number} dt - Elapsed time in seconds.
 * @returns {{ position: number, velocity: number }} The updated spring state.
 */
export function applySpring(
  { position, velocity, acceleration, stiffness, damping },
  dt,
) {
  // Solve for velocity at the midpoint so a long step cannot add energy
  // to an unforced spring.
  const halfDt = dt * HALF
  const midVelocity =
    (velocity + halfDt * (acceleration - stiffness * position)) /
    (UNIT_MASS + halfDt * (damping + halfDt * stiffness))

  return {
    position: position + midVelocity * dt,
    velocity: midVelocity + (midVelocity - velocity),
  }
}
