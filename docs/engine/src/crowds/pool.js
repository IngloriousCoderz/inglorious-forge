import { fps } from "@inglorious/engine/behaviors/fps.js"
import { renderFps } from "@inglorious/renderer-2d/debug/fps.js"
import { renderText } from "@inglorious/renderer-2d/shapes/text.js"
import {
  addTo,
  createPool,
  removeFrom,
} from "@inglorious/utils/data-structures/pool.js"
import { random } from "@inglorious/utils/math/rng.js"
import { v } from "@inglorious/utils/v.js"

const MAX_BUBBLES = 1000
const WIDTH = 800
const HEIGHT = 600
const RADIUS = 24
const FULL_TURN = 2 * Math.PI
const WHITE = 0xffffff

// The same bubbles as in the entities example, kept as one entity holding a pool:
// one typed array per property instead of one entity per bubble.
export default {
  types: {
    Bubbles: [
      {
        start(entity) {
          for (let i = 0; i < MAX_BUBBLES; i++) addBubble(entity.bubbles)
        },

        update(entity, dt) {
          const pool = entity.bubbles

          // From last to first: a removed bubble's place is taken by the last one,
          // which has already moved this frame.
          for (let i = pool.count - 1; i >= 0; i--) {
            pool.x[i] += pool.vx[i] * dt
            pool.z[i] += pool.vz[i] * dt

            const isOut =
              pool.x[i] < 0 ||
              pool.x[i] > WIDTH ||
              pool.z[i] < 0 ||
              pool.z[i] > HEIGHT
            if (isOut) removeFrom(pool, i)
          }

          if (pool.count < MAX_BUBBLES) addBubble(pool)
        },

        render(entity, ctx) {
          const pool = entity.bubbles

          ctx.save()
          for (let i = 0; i < pool.count; i++) {
            ctx.strokeStyle = `#${pool.color[i].toString(16).padStart(6, "0")}`
            ctx.beginPath()
            ctx.arc(pool.x[i], -pool.z[i], RADIUS, 0, FULL_TURN)
            ctx.stroke()
          }
          ctx.restore()
        },
      },
    ],

    Fps: [{ render: renderFps }, fps()],

    ActiveBubbles: [
      { render: renderText },
      {
        update(entity, dt, api) {
          const { count } = api.getEntity("bubbles").bubbles
          entity.value = `Active bubbles: ${count}`
        },
      },
    ],
  },

  entities: {
    game: { devMode: true },

    bubbles: {
      type: "Bubbles",
      position: v(0, 0, 0),
      bubbles: createPool(MAX_BUBBLES, {
        x: Float64Array,
        z: Float64Array,
        vx: Float64Array,
        vz: Float64Array,
        color: Uint32Array,
      }),
    },

    fps: {
      type: "Fps",
      position: v(0, 0, 600),
      layer: 1,
    },

    activeBubbles: {
      type: "ActiveBubbles",
      position: v(0, 0, 580),
      layer: 1,
    },
  },
}

function addBubble(pool) {
  const i = addTo(pool)
  if (i < 0) return

  pool.x[i] = random(0, WIDTH)
  pool.z[i] = random(0, HEIGHT)
  pool.vx[i] = random(-50, 50)
  pool.vz[i] = random(-50, 50)
  pool.color[i] = Math.floor(Math.random() * WHITE)
}
