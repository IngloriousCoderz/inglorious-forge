import { divide, sum } from "@inglorious/utils/vector.js"

import { seekSteering } from "./seek.js"

/**
 * Seeks the neighbors' center of mass (*AI for Games*, "Flocking and Swarming";
 * Reynolds' boids, https://www.red3d.com/cwr/boids/). `null` without
 * neighbors. The game picks the neighbors, as for `separationSteering`.
 */
export function cohesionSteering(entity, neighbors) {
  const others = neighbors.filter((neighbor) => neighbor !== entity)

  if (!others.length) {
    return null
  }

  const center = divide(
    sum(...others.map(({ position }) => position)),
    others.length,
  )

  return seekSteering(entity, { position: center })
}
