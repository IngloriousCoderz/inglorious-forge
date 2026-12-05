import {
  burst,
  createParticles,
  particles,
} from "@inglorious/engine/behaviors/particles.js"
import { renderParticles } from "@inglorious/renderer-2d/crowds/particles.js"
import { renderText } from "@inglorious/renderer-2d/shapes/text.js"
import { v } from "@inglorious/utils/v.js"

const EVERY = 0.05 // seconds between bursts
const COLORS = ["#ffd166", "#ef476f", "#06d6a0", "#118ab2"]

// A fountain: a burst of sparks every twentieth of a second, thrown up and pulled down.
// The sparks are a pool inside the `sparks` entity, not entities of their own. The
// fountain only says it spouted; the sparks answer with a burst.
export default {
  types: {
    Fountain: [
      {
        update(entity, dt, api) {
          entity.timer += dt
          if (entity.timer < EVERY) return
          entity.timer -= EVERY
          entity.bursts++

          api.notify("fountainSpout", {
            position: entity.position,
            color: COLORS[entity.bursts % COLORS.length],
          })
        },
      },
    ],

    Sparks: [
      { render: renderParticles },
      particles(),
      {
        fountainSpout(entity, { position, color }) {
          burst(entity, {
            count: 20,
            position,
            spread: v(4, 0, 0),
            velocity: v(0, 0, 420),
            acceleration: [v(-150, 0, -450), v(150, 0, -300)],
            lifetime: [1, 2],
            tint: color,
          })
        },
      },
    ],

    Count: [
      { render: renderText },
      {
        update(entity, dt, api) {
          const { count } = api.getEntity("sparks").particles
          entity.value = `Sparks: ${count}`
        },
      },
    ],
  },

  entities: {
    game: { backgroundColor: "#1d1f33" },

    fountain: {
      type: "Fountain",
      position: v(400, 0, 100),
      timer: 0,
      bursts: 0,
    },

    // No image: each spark is a square of `size` in its burst's colour.
    sparks: createParticles({
      id: "sparks",
      type: "Sparks",
      capacity: 2048,
      size: v(3, 3, 0),
    }),

    count: {
      type: "Count",
      position: v(0, 0, 600),
      color: "white",
      layer: 1,
    },
  },
}
