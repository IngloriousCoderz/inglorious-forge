import { alignmentSteering } from "@inglorious/engine/ai/movement/dynamic/alignment.js"
import { avoidWallsSteering } from "@inglorious/engine/ai/movement/dynamic/avoid-walls.js"
import { cohesionSteering } from "@inglorious/engine/ai/movement/dynamic/cohesion.js"
import { separationSteering } from "@inglorious/engine/ai/movement/dynamic/separation.js"
import {
  blend,
  integrate,
  prioritize,
} from "@inglorious/engine/ai/movement/dynamic/steering.js"
import { wanderSteering } from "@inglorious/engine/ai/movement/dynamic/wander.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { pi } from "@inglorious/utils/math/trigonometry.js"
import { merge } from "@inglorious/utils/object.js"
import { v } from "@inglorious/utils/v.js"
import { createVector, magnitude, subtract } from "@inglorious/utils/vector.js"

const BOIDS = 24
const NEIGHBORHOOD = 100

export default {
  types: {
    Boid: [
      {
        render: renderCharacter,
        update(entity, dt, api) {
          const game = api.getEntity("game")
          const neighbors = api
            .getEntities("Boid")
            .filter(
              (other) =>
                other.id !== entity.id &&
                magnitude(subtract(other.position, entity.position)) <
                  NEIGHBORHOOD,
            )

          const flocking = blend(entity, [
            [separationSteering(entity, neighbors, { threshold: 40 }), 2],
            [cohesionSteering(entity, neighbors), 1],
            [alignmentSteering(entity, neighbors), 1],
            [
              wanderSteering(entity, { wanderOffset: 50, wanderRadius: 25 }),
              0.5,
            ],
          ])
          const steering = prioritize([
            avoidWallsSteering(entity, game.size),
            flocking,
          ])

          merge(entity, integrate(entity, steering, dt))
        },
      },
    ],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    ...Object.fromEntries(
      Array.from({ length: BOIDS }, (_, i) => [
        `boid${i}`,
        {
          type: "Boid",
          maxAcceleration: 400,
          maxSpeed: 150,
          maxAngularSpeed: pi() / 8,
          position: v(200 + (i % 6) * 80, 0, 150 + Math.floor(i / 6) * 80),
          velocity: createVector(100, (i * pi()) / 5),
          collisions: {
            bounds: { shape: "circle", radius: 8 },
          },
        },
      ]),
    ),
  },
}
