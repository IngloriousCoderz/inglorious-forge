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
        sceneClick(entity, position, api) {
          const entities = api.getEntities()

          const characters = filter(
            entities,
            (_, { type }) => type === "Character",
          )
          const ids = Object.keys(characters)

          const maxId = ids.length
            ? Number(ids[ids.length - 1].replace("character", ""))
            : 0

          api.notify("add", {
            id: `character${maxId + 1}`,
            type: "Character",
            position,
            orientation: random(0, 2 * pi(), 0.01),
            collisions: {
              hitbox: { shape: "circle", radius: 12 },
            },
          })
        },

        entityClick(entity, id, api) {
          api.notify("remove", id)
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

    mouse: createMouseEntity({
      position: v(400, 0, 300),
      collisions: {
        hitbox: { shape: "point" },
      },
    }),
  },
}
