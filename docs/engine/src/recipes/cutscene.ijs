import { phaseAt } from "@inglorious/engine/animation/timeline.js"
import {
  controlTypes,
  createControlEntities,
} from "@inglorious/engine/behaviors/input/controls.js"
import { renderCircle } from "@inglorious/renderer-2d/shapes/circle.js"
import { renderRectangle } from "@inglorious/renderer-2d/shapes/rectangle.js"
import { easeInCubic, easeOutBack } from "@inglorious/utils/math/easing.js"
import { lerp } from "@inglorious/utils/math/linear-interpolation.js"
import { v } from "@inglorious/utils/v.js"

const speed = 60
const wide = 160
const close = 16
const pulses = 2
const swell = 0.4

// The cutscene's script: each phase's name and seconds, in the order they play.
const script = { closeIn: 0.8, look: 0.4, pulse: 1.2, pullBack: 0.8 }

/**
 * A cutscene over a paused world: press Space and the world stops, a ring closes in
 * on the green dot, pulses, opens up again, and the world goes on.
 *
 * The ring keeps updating while the world is paused (`updatesWhilePaused`), adding
 * up the seconds; `phaseAt` says which phase of the script it is in and how far
 * into it. Each move eases that progress with a curve before `lerp` turns it into
 * a radius: the ring snaps shut past the dot and settles (`easeOutBack`), and opens
 * slowly, then fast (`easeInCubic`).
 */
export default {
  types: {
    ...controlTypes(),

    Dot: [
      { render: renderRectangle },

      {
        update(entity, dt) {
          entity.position[0] = (entity.position[0] + speed * dt) % 304
        },
      },
    ],

    Spotlight: [
      { render: renderCircle },

      {
        press(entity, _, api) {
          if (entity.time !== null) return

          entity.time = 0
          api.notify("pause")
        },

        update(entity, dt, api) {
          if (entity.time === null) return

          entity.time += dt
          const { name, progress, isDone } = phaseAt(script, entity.time)
          entity.position = v(...api.getEntity(entity.targetId).position)
          entity.radius = radiusIn(name, progress)
          entity.color = "white"

          if (isDone) {
            entity.time = null
            entity.color = "transparent"
            api.notify("resume")
          }
        },
      },
    ],
  },

  entities: {
    ...createControlEntities({ Space: "press" }, []),

    game: {
      devMode: true,
      size: [320, 200],
    },

    dot1: {
      type: "Dot",
      position: v(0, 20, 0),
      size: v(16, 16, 0),
      color: "red",
    },
    dot2: {
      type: "Dot",
      position: v(100, 80, 0),
      size: v(16, 16, 0),
      color: "green",
    },
    dot3: {
      type: "Dot",
      position: v(200, 140, 0),
      size: v(16, 16, 0),
      color: "blue",
    },

    spotlight: {
      type: "Spotlight",
      targetId: "dot2",
      updatesWhilePaused: true,
      time: null, // seconds into the cutscene, null when none is playing
      position: v(0, 0, 0),
      radius: wide,
      thickness: 2,
      color: "transparent",
    },
  },
}

/** The ring's radius in each phase of the script. */
function radiusIn(name, progress) {
  switch (name) {
    case "closeIn":
      return lerp(wide, close, easeOutBack(progress))
    case "look":
      return close
    case "pulse":
      return close * (1 + swell * Math.sin(progress * pulses * 2 * Math.PI))
    default:
      return lerp(close, wide, easeInCubic(progress))
  }
}
