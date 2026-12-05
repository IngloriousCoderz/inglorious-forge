import {
  burst,
  createParticles,
  particles,
} from "@inglorious/engine/behaviors/particles.js"
import {
  drawTextGrid,
  putParticles,
} from "@inglorious/renderer-2d/text-grid.js"
import {
  bar,
  clearTextGrid,
  createTextGrid,
  fillCells,
  putBox,
  putChar,
  putText,
} from "@inglorious/utils/data-structures/text-grid.js"
import { v } from "@inglorious/utils/v.js"

const COLUMNS = 80
const ROWS = 30
// 80 cells of 10 pixels and 30 of 20 fill the 800x600 game, as a terminal would.
const LAYOUT = { cellWidth: 10, cellHeight: 20 }
const CORE = { x: 405, z: 270 } // the middle of cell (40, 16), in world pixels
const SPOUT_EVERY = 0.08 // seconds between sparks
const VENT_EVERY = 4 // seconds for the heat to fill up
const HOT = 0.75
const SHAKE_PIXELS = 8
const SHAKE_DECAY = 2 // per second

const DIM = { color: "#6f7f77" }
const FRAME = { color: "#39ff88", border: "double" }
const TITLE = { color: "#0b0f0e", background: "#39ff88", align: "center" }
const WARM = { color: "#ffb347" }
const DANGER = { color: "#ff4d6d" }
const COUNT = { color: "#39ff88", align: "right" }
const CORE_FILL = { background: "#1a1230" }
const CORE_BOX = { color: "#b388ff", border: "round" }
const CORE_ON = { color: "#f4fff8" }
const CORE_OFF = { color: "#b388ff" }
const ALERT = { color: "#ff4d6d", align: "center" }
const CALM = { color: "#6f7f77", align: "center" }
const BORDERS = ["single", "double", "heavy", "round"]

// The grid is how the screen looks, not game state, so it lives outside the store:
// each render clears it and writes the frame again from the entities.
const grid = createTextGrid(COLUMNS, ROWS, DIM.color)

// A reactor heats up, spitting sparks, and vents when the heat is full: the sparks
// burst and the screen shakes. Everything on screen is characters in one grid.
export default {
  types: {
    Reactor: [
      {
        update(entity, dt, api) {
          entity.time += dt
          entity.heat += dt / VENT_EVERY
          if (entity.heat >= 1) {
            entity.heat = 0
            entity.vents++
            api.notify("reactorVent")
          }

          entity.spout += dt
          if (entity.spout >= SPOUT_EVERY) {
            entity.spout -= SPOUT_EVERY
            api.notify("reactorSpout", { heat: entity.heat })
          }
        },
      },
    ],

    Sparks: [
      particles(),
      {
        reactorSpout(entity, { heat }) {
          burst(entity, {
            count: 2,
            position: v(CORE.x, 0, CORE.z + 60),
            velocity: v(0, 0, 350),
            acceleration: [v(-150, 0, -600), v(150, 0, -450)],
            lifetime: [1, 1.6],
            tint: heat > HOT ? DANGER.color : WARM.color,
          })
        },

        reactorVent(entity) {
          for (const tint of [CORE_OFF.color, CORE_ON.color]) {
            burst(entity, {
              count: 60,
              position: v(CORE.x, 0, CORE.z),
              spread: v(10, 0, 10),
              acceleration: [v(-900, 0, -900), v(900, 0, 900)],
              lifetime: [0.5, 1],
              tint,
            })
          }
        },
      },
    ],

    Screen: [
      {
        update(entity, dt) {
          entity.shake = Math.max(0, entity.shake - dt * SHAKE_DECAY)
        },

        reactorVent(entity) {
          entity.shake = 1
        },

        render(entity, ctx, api) {
          const { heat, vents, time } = api.getEntity("reactor")
          const isHot = heat > HOT
          const isBlinkOn = Math.floor(time * 4) % 2 === 0

          clearTextGrid(grid)
          putBox(grid, 0, 0, COLUMNS, ROWS, FRAME)
          putText(grid, COLUMNS / 2, 0, " REACTOR ", TITLE)

          const percent = `${Math.round(heat * 100)}%`.padStart(4)
          putText(
            grid,
            4,
            2,
            `HEAT [${bar(30, heat)}]${percent}`,
            isHot ? DANGER : WARM,
          )
          putText(grid, COLUMNS - 4, 2, `VENTS ${vents}`, COUNT)

          fillCells(grid, 33, 13, 15, 7, CORE_FILL)
          putBox(grid, 33, 13, 15, 7, CORE_BOX)
          putChar(
            grid,
            40,
            16,
            isBlinkOn ? "◉" : "○",
            isBlinkOn ? CORE_ON : CORE_OFF,
          )

          if (isHot && isBlinkOn) {
            putText(grid, COLUMNS / 2, 22, "▲ PRESSURE CRITICAL ▲", ALERT)
          } else if (!isHot) {
            putText(grid, COLUMNS / 2, 22, "core stable", CALM)
          }

          BORDERS.forEach((border, index) => {
            const column = 8 + index * 17
            putBox(grid, column, 25, 13, 3, { ...DIM, border })
            putText(grid, column + 6.5, 26, border, CALM)
          })

          putParticles(grid, api.getEntity("sparks"), LAYOUT)

          const shake = entity.shake * SHAKE_PIXELS
          drawTextGrid(ctx, grid, {
            ...LAYOUT,
            x: (Math.random() * 2 - 1) * shake,
            y: (Math.random() * 2 - 1) * shake,
          })
        },
      },
    ],
  },

  entities: {
    game: { backgroundColor: "#0b0f0e" },

    reactor: { type: "Reactor", time: 0, heat: 0, spout: 0, vents: 0 },

    sparks: createParticles({ id: "sparks", type: "Sparks", capacity: 512 }),

    // The grid stands on the screen's position: the bottom left corner of the game.
    screen: { type: "Screen", position: v(0, 0, 0), shake: 0 },
  },
}
