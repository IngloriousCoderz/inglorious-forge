import {
  createTouchEntity,
  touch,
} from "@inglorious/engine/behaviors/input/touch.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { v } from "@inglorious/utils/v.js"

export default {
  types: {
    Touch: touch(),

    Character: [
      { render: renderCharacter },
      {
        entityTouchMove(entity, { targetId, position }) {
          if (targetId !== entity.id) return

          entity.position = position
        },
      },
    ],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    touch: createTouchEntity(),

    character: {
      type: "Character",
      velocity: v(0, 0, 0),
      position: v(400, 0, 300),
      collisions: { touch: { shape: "circle", radius: 12 } },
    },
  },
}
