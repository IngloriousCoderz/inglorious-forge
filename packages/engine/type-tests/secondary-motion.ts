import type { GameConfig, Render } from "../types"
import {
  secondaryMotion,
  type SecondaryMotionEntity,
} from "../types/behaviors/secondary-motion"

const render: Render<SecondaryMotionEntity> = (entity, ctx) => {
  ctx.rotate(entity.secondary.angle)
}

export default {
  types: {
    Robot: [
      { render },
      secondaryMotion({ stiffness: 100, damping: 10, maxAngle: 0.6 }),
    ],
  },
} satisfies GameConfig
