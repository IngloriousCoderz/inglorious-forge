import { drawOrder } from "@inglorious/engine/core/draw-order.js"
import { pipe } from "@inglorious/utils/functions"
import { to2D } from "@inglorious/utils/vector.js"

import { absolutePosition } from "./absolute-position.js"
import { infiniteLoop } from "./infinite-loop.js"

const ORIGIN = 0
const DEFAULT_ZOOM = 1
const HALF = 2

const augmentRender = pipe(absolutePosition, infiniteLoop)

/**
 * Draws every entity with a position, the further first, through the active
 * camera if there is one.
 */
export function worldRenderer(canvas) {
  const ctx = canvas.getContext("2d")

  return (entities, api) => {
    const { game, ...worldEntities } = entities

    const [gameWidth, gameHeight] = game.size
    ctx.fillStyle = game.backgroundColor || "lightgrey"
    ctx.fillRect(ORIGIN, ORIGIN, gameWidth, gameHeight)

    const camera = Object.values(entities).find(
      (entity) => entity.type === "Camera" && entity.isActive,
    )

    ctx.save()

    try {
      if (camera && !game.devMode) {
        const [cameraX, cameraZ] = to2D(camera.position)
        const zoom = camera.zoom ?? DEFAULT_ZOOM

        ctx.translate(gameWidth / HALF, gameHeight / HALF)
        ctx.scale(zoom, zoom)
        ctx.translate(ORIGIN, -gameHeight)
        ctx.translate(-cameraX, cameraZ)
      }

      Object.values(worldEntities)
        .filter(({ position }) => position)
        .toSorted(drawOrder)
        .forEach((entity) => {
          const type = api.getType(entity.type)
          const { render } = type
          if (render) {
            const augmentedRender = augmentRender(render)
            augmentedRender(entity, ctx, api)
          }
        })
    } finally {
      ctx.restore()
    }
  }
}
