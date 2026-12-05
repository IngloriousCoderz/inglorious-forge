import { divide, sum, zero } from "@inglorious/utils/vector.js"

import { matchVelocitySteering } from "./match-velocity.js"

/**
 * Matches the neighbors' average velocity, so a flock heads the same way at the
 * same pace (*AI for Games*, "Flocking and Swarming", alignment as velocity
 * matching; Reynolds' boids, https://www.red3d.com/cwr/boids/). Not to be
 * confused with `align`, which turns to an orientation. `null` without
 * neighbors. The game picks the neighbors, as for `separationSteering`.
 */
export function alignmentSteering(entity, neighbors, options) {
  const others = neighbors.filter((neighbor) => neighbor !== entity)

  if (!others.length) {
    return null
  }

  const velocity = divide(
    sum(...others.map((neighbor) => neighbor.velocity ?? zero())),
    others.length,
  )

  return matchVelocitySteering(entity, { velocity }, options)
}
