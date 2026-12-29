import { secondaryMotion } from "@inglorious/engine/behaviors/secondary-motion.js"
import { pixelSprite } from "@inglorious/renderer-2d/image/pixels.js"
import { v } from "@inglorious/utils/v.js"

const X = 0
const RATE = 2
const palette = { B: "#58d6cc", D: "#152640", W: "#ffffff", R: "#ff695c" }
const body = pixelSprite(
  [
    "....BBB....",
    ".BBBBBBBBB.",
    "BBDDDDDDDBB",
    "BBDWDDDWDBB",
    "BBDDDDDDDBB",
    ".BBBBBBBBB.",
    "..DD...DD..",
  ],
  palette,
  10,
)
const antenna = pixelSprite(
  [".R.", "RWR", ".R.", ".B.", ".B.", ".B.", ".B."],
  palette,
  10,
)

export default {
  types: {
    Robot: [
      {
        update(entity, dt) {
          entity.time += dt
          const offset = 140 * Math.sin(RATE * entity.time)
          entity.position[X] = 400 + offset
          entity.acceleration = v(-RATE * RATE * offset, 0, 0)
        },

        render(entity, ctx) {
          ctx.drawImage(body, -body.width / 2, 0)
          ctx.save()
          ctx.rotate(entity.secondary.angle)
          ctx.drawImage(antenna, -antenna.width / 2, -antenna.height)
          ctx.restore()
        },
      },
      secondaryMotion({ stiffness: 100, damping: 10, maxAngle: 0.6 }),
    ],
  },

  entities: {
    game: { type: "Game", backgroundColor: "#253b56" },
    robot: { type: "Robot", position: v(400, 300, 0), time: 0 },
  },
}
