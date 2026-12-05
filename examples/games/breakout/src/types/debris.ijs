import { burst, particles } from "@inglorious/engine/behaviors/particles.js"
import { renderParticles } from "@inglorious/renderer-2d/crowds/particles.js"
import { v } from "@inglorious/utils/v.js"

import { brickColourOf, brickTierOf } from "@/atlas.js"

// The colours of the five bricks on the sheet, which the debris of a knocked brick is
// coloured to match. These are the original's own values rather than anything read off
// the artwork, which is what a particle needs: it is drawn in the brick's colour, not in
// the colour of the pixels that happen to be there.
export const BRICK_COLORS = {
  1: "rgb(99, 155, 255)",
  2: "rgb(106, 190, 47)",
  3: "rgb(217, 87, 99)",
  4: "rgb(215, 123, 186)",
  5: "rgb(251, 242, 54)",
}

const X = 0
const Y = 1
const HALF = 2
const NO_DEPTH = 0
const ONE = 1

/**
 * The debris a brick throws off when hit: one entity for every piece, held in a typed
 * pool. The brick only says it was hit; throwing debris is this entity's answer to that.
 */
export const Debris = [
  { render: renderParticles },
  particles(),
  {
    brickHit(entity, { id, hp }, api) {
      knockOff(entity, api.getEntity(id), hp)
    },
  },
]

/**
 * Throws a brick's own colour off it, in the middle of it and falling.
 *
 * The colour is the brick's and how opaque it starts is its tier's, so a brick further
 * down the sheet throws brighter debris. The original fades the debris from that opacity to
 * nothing over its lifetime, which is what the particle does on its own, so only the
 * starting opacity is worth saying here.
 *
 * It is coloured by the hits the brick had when it was hit, which the hit carries, rather
 * than by what it has left now.
 */
function knockOff(entity, brick, hp) {
  const [width, height] = brick.size
  const spread = v(10, 10, NO_DEPTH)
  const fall = -80
  const tier = brickTierOf(hp)

  burst(entity, {
    count: 64,
    position: v(
      brick.position[X] + width / HALF,
      brick.position[Y] - height / HALF,
      NO_DEPTH,
    ),
    spread,
    lifetime: [0.5, 1],
    // Downwards in the original, which counts from the top of the screen. This world
    // counts from the floor, so falling is the smaller of the two.
    acceleration: [v(-15, fall, NO_DEPTH), v(15, NO_DEPTH, NO_DEPTH)],
    opacity: (55 / 255) * (tier + ONE),
    tint: BRICK_COLORS[brickColourOf(hp)],
  })
}
