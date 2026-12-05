import { renderImage } from "@inglorious/renderer-2d/image/image.js"

import { brickFrame } from "@/atlas.js"

const ONE = 1

/**
 * A brick the ball can knock down a piece at a time.
 *
 * How many hits a brick has left is what decides where it is drawn from and what it is
 * worth, because the sheet's bricks run in one unbroken sequence from the plain blue one at
 * the top to the hardest at the bottom. So a brick carries `hp` and nothing else about
 * itself, and being hit takes one off it -- the original's two fields and its ordering of
 * them are the same number written out longhand.
 *
 * That leaves the hardest brick taking ten hits and the plainest one taking a single hit,
 * which is what makes a level's bricks worth choosing.
 *
 * The hit is announced rather than taken as a message, so that whatever scores the hit does
 * not have to be the thing that found the collision. It carries the hits the brick had left
 * when it was hit, because that is what it was worth at the time.
 */
export const Brick = {
  render: renderImage,

  create(entity) {
    entity.image = { ...entity.image, id: "breakout", ...brickFrame(entity.hp) }
  },

  // The hit is broadcast, so every brick in the game hears it and only the one it names
  // was hit. This is why the check is here: without it a single hit knocks down every
  // brick on the level at once.
  brickHit(entity, { id }, api) {
    if (id !== entity.id) return

    entity.hp -= ONE

    if (entity.hp < ONE) {
      api.notify("brickBreak", id)
      api.notify("remove", id)

      return
    }

    entity.image = { ...entity.image, id: "breakout", ...brickFrame(entity.hp) }
  },
}
