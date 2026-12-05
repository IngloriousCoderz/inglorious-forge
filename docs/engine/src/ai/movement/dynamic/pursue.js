import {
  DEFAULT_MAX_PREDICTION,
  pursue,
} from "@inglorious/engine/ai/movement/dynamic/pursue.js"
import {
  createMouseEntity,
  mouse,
} from "@inglorious/engine/behaviors/input/mouse.js"
import { clamped } from "@inglorious/engine/behaviors/physics/clamped.js"
import { renderCharacter } from "@inglorious/renderer-2d/debug/character.js"
import { renderMouse } from "@inglorious/renderer-2d/debug/mouse.js"
import { merge } from "@inglorious/utils/object.js"
import { v } from "@inglorious/utils/v.js"

export default {
  types: {
    Mouse: [{ render: renderMouse }, mouse()],

    Character: [
      {
        render: renderCharacter,
        update(entity, dt, api) {
          const mouse = api.getEntity("mouse")
          const parameters = api.getEntity("parameters")
          const { fields } = parameters.groups.pursue

          merge(
            entity,
            pursue(entity, mouse, dt, {
              maxPrediction: fields.maxPrediction.value,
            }),
          )
        },
      },
      clamped(),
    ],

    Form: {
      fieldChange(entity, { id, value }) {
        entity.groups.pursue.fields[id].value = value
      },
    },
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    mouse: createMouseEntity({
      position: v(400, 0, 300),
      velocity: v(0, 0, 0),
    }),

    character: {
      type: "Character",
      maxAcceleration: 1000,
      maxSpeed: 250,
      position: v(400, 0, 300),
      collisions: {
        bounds: { shape: "circle", radius: 12 },
      },
    },

    parameters: {
      type: "Form",
      position: v(800 - 343, 0, 600),
      groups: {
        pursue: {
          title: "Pursue",
          fields: {
            maxPrediction: {
              label: "Max Prediction",
              inputType: "number",
              defaultValue: DEFAULT_MAX_PREDICTION,
            },
          },
        },
      },
    },
  },
}
