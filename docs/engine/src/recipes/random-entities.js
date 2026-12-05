import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { random } from "@inglorious/utils/math/rng.js"
import { pi } from "@inglorious/utils/math/trigonometry.js"

export default {
  types: {
    Character: [{ render: renderCharacter }],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    ...Object.fromEntries(
      Array(100)
        .fill(null)
        .map((_, index) => [
          `character${index + 1}`,
          {
            id: `character${index + 1}`,
            type: "Character",
            position: [random(0, 800), 0, random(0, 600)],
            orientation: random(0, 2 * pi(), 0.01),
          },
        ]),
    ),
  },
}
