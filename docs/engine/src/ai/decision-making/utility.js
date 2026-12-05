import { arrive } from "@inglorious/engine/ai/movement/dynamic/arrive.js"
import { evade } from "@inglorious/engine/ai/movement/dynamic/evade.js"
import { wander } from "@inglorious/engine/ai/movement/dynamic/wander.js"
import {
  createMouseEntity,
  mouse,
} from "@inglorious/engine/behaviors/input/mouse.js"
import { clampToBounds, flip } from "@inglorious/engine/physics/bounds.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { renderMouse } from "@inglorious/renderer-2d/debug/mouse.js"
import { fsm } from "@inglorious/store/fsm"
import { chooseByUtility } from "@inglorious/utils/algorithms/utility.js"
import { clamp } from "@inglorious/utils/math/number.js"
import { pi } from "@inglorious/utils/math/trigonometry.js"
import { merge } from "@inglorious/utils/object.js"
import { v } from "@inglorious/utils/v.js"
import { length, subtract, zero } from "@inglorious/utils/vector.js"

const SIGHT = 300
const TIRING = 0.2
const RESTING = 0.4

const COMMITMENT = 2

// Every frame each option gets a score and the best one is the next state:
// the character hunts the mouse when it is close and the character is fresh,
// keeps away from it when tired, and wanders when nothing else scores higher.
// The current state's score is doubled, so the character commits to what it is
// doing instead of flickering between two options scoring about the same.
function choose(entity, mouse) {
  const distance = length(subtract(entity.position, mouse.position))
  const near = clamp(1 - distance / SIGHT, 0, 1)

  const scores = {
    meandering: 0.25,
    hunting: near * entity.energy * 1.5,
    escaping: near * (1 - entity.energy),
  }
  scores[entity.state] *= COMMITMENT

  entity.state = chooseByUtility(scores)
}

function rest(entity, dt, change) {
  entity.energy = clamp(entity.energy + change * dt, 0, 1)
}

export default {
  types: {
    Mouse: [{ render: renderMouse }, mouse()],

    Character: [
      { render: renderCharacter },
      fsm({
        meandering: {
          update(entity, dt, api) {
            const game = api.getEntity("game")
            merge(entity, wander(entity, dt))
            flip(entity, game.size)
            rest(entity, dt, RESTING)
            choose(entity, api.getEntity("mouse"))
          },
        },

        hunting: {
          update(entity, dt, api) {
            const game = api.getEntity("game")
            const mouse = api.getEntity("mouse")
            merge(entity, arrive(entity, mouse, dt))
            clampToBounds(entity, game.size)
            rest(entity, dt, -TIRING)
            choose(entity, mouse)
          },
        },

        escaping: {
          update(entity, dt, api) {
            const game = api.getEntity("game")
            const mouse = api.getEntity("mouse")
            merge(entity, evade(entity, { ...mouse, velocity: zero() }, dt))
            clampToBounds(entity, game.size)
            rest(entity, dt, RESTING)
            choose(entity, mouse)
          },
        },
      }),
    ],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    mouse: createMouseEntity(),

    character: {
      type: "Character",
      state: "meandering",
      energy: 1,
      maxAcceleration: 1000,
      maxSpeed: 250,
      maxAngularSpeed: pi() / 4,
      position: v(400, 0, 300),
      collisions: {
        bounds: { shape: "circle", radius: 12 },
      },
    },
  },
}
