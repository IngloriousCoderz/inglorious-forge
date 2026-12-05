import {
  createMouseEntity,
  mouse,
} from "@inglorious/engine/behaviors/input/mouse.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { renderMouse } from "@inglorious/renderer-2d/debug/mouse.js"
import { random } from "@inglorious/utils/math/rng.js"
import { pi } from "@inglorious/utils/math/trigonometry.js"
import { filter } from "@inglorious/utils/object.js"
import { v } from "@inglorious/utils/v.js"

export default {
  types: {
    Mouse: [
      { render: renderMouse },
      mouse(),
      {
        mouseClick(entity, position, api) {
          const entities = api.getEntities()
          const characters = filter(
            entities,
            (_, { type }) => type === "Character",
          )
          const ids = Object.keys(characters)

          api.notify("add", {
            id: `character${ids.length + 1}`,
            type: "Character",
            position,
            orientation: random(0, 2 * pi(), 0.01),
          })
        },
      },
    ],

    Character: [{ render: renderCharacter }],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    mouse: createMouseEntity({ position: v(400, 0, 300) }),
  },
}
