import { modernControls } from "@inglorious/engine/behaviors/controls/kinematic/modern.js"
import {
  controlTypes,
  createControlEntities,
} from "@inglorious/engine/behaviors/input/controls.js"
import { clamped } from "@inglorious/engine/behaviors/physics/clamped.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { pi } from "@inglorious/utils/math/trigonometry.js"
import { v } from "@inglorious/utils/v.js"

export default {
  types: {
    ...controlTypes(),

    Character: [{ render: renderCharacter }, modernControls(), clamped()],

    Game: {
      // Once the server says who this player is. With a `playerId`, the
      // character answers only this player's moves, in both games; a reload
      // replaces it with one owned by the new player.
      sessionStart(entity, { playerId }, api) {
        api.notify("add", {
          playerId,
          id: "player2",
          type: "Character",
          position: v(600, 0, 300),
          orientation: pi(),
          movement: {},
          collisions: {
            bounds: { shape: "circle", radius: 12 },
          },
        })
      },
    },
  },

  entities: {
    ...createControlEntities({
      KeyI: "moveUp",
      KeyK: "moveDown",
      KeyJ: "moveLeft",
      KeyL: "moveRight",
    }),

    game: {
      type: "Game",
      multiplayer: {
        serverUrl: "wss://inglorious-server.onrender.com",
        // Both games share one page: a token kept in `sessionStorage` would
        // make the second one the same player as the first.
        storage: null,
      },
      devMode: true,
    },
  },
}
