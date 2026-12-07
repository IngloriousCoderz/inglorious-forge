import { hover } from "@inglorious/engine/behaviors/input/hover.js"
import {
  createMouseEntity,
  mouse,
} from "@inglorious/engine/behaviors/input/mouse.js"
import { button } from "@inglorious/engine/behaviors/ui/button.js"
import { renderMouse } from "@inglorious/renderer-2d/debug/mouse.js"
import { renderButton } from "@inglorious/renderer-2d/form/button.js"
import { v } from "@inglorious/utils/v.js"

export default {
  types: {
    Mouse: [{ render: renderMouse }, mouse(), hover()],

    Button: [{ render: renderButton }, button()],
  },

  entities: {
    game: {
      type: "Game",
      devMode: true,
    },

    mouse: createMouseEntity(),

    play: {
      type: "Button",
      position: v(400, 0, 300),
      size: v(160, 60, 0),
      label: "Play",
      color: "#393664",
      backgroundColor: "white",
      collisions: { hitbox: { shape: "rectangle" } },
    },
  },
}
