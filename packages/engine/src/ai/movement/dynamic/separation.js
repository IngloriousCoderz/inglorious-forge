import { magnitude, multiply, subtract, sum } from "@inglorious/utils/vector.js"

export const DEFAULT_THRESHOLD = 50
export const DEFAULT_DECAY_COEFFICIENT = 1_000_000

const DEFAULT_MAX_ACCELERATION = 0

/**
 * Pushes away from every neighbor closer than `threshold`, harder the closer
 * it is: `decayCoefficient / distance²`, at most `maxAcceleration` each
 * (*AI for Games*, "Separation"; one of Craig Reynolds' three boids rules,
 * https://www.red3d.com/cwr/boids/). `null` when no neighbor is that close.
 *
 * The game picks the neighbors (all of a pool, a grid cell's, a spatial index
 * query), so the cost of looking for them stays in its hands.
 *
 * Rejected: a push falling off linearly with distance, the book's other option,
 * which lets crowded boids overlap; the inverse square keeps them apart.
 */
export function separationSteering(
  entity,
  neighbors,
  {
    threshold = DEFAULT_THRESHOLD,
    decayCoefficient = DEFAULT_DECAY_COEFFICIENT,
  } = {},
) {
  const maxAcceleration = entity.maxAcceleration ?? DEFAULT_MAX_ACCELERATION

  let linear = null

  for (const neighbor of neighbors) {
    if (neighbor === entity) continue

    const direction = subtract(entity.position, neighbor.position)
    const distance = magnitude(direction)

    if (!distance || distance >= threshold) continue

    const strength = Math.min(
      decayCoefficient / (distance * distance),
      maxAcceleration,
    )
    const push = multiply(direction, strength / distance)
    linear = linear ? sum(linear, push) : push
  }

  return linear && { linear }
}
