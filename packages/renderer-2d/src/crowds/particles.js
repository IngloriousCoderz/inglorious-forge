import { particleOpacity } from "@inglorious/engine/behaviors/particles.js"

import { renderImage } from "../image/image.js"

const FIRST = 0
const HALF = 2
const DEFAULT_SIZE = 1
const DEFAULT_TINT = "white"
const OPAQUE = 1

/**
 * Draws every particle of a particles entity (`createParticles` in
 * `@inglorious/engine/behaviors/particles.js`): its `image`, tinted with the particle's
 * colour, or a square of its `size` in that colour when it has no image. Each one fades
 * as it ages.
 *
 * One entity draws them all, so they share its `layer`: they are drawn together, above
 * or below the rest of the world, in the order they were emitted.
 *
 * @example
 * ```js
 * types: { Particles: [{ render: renderParticles }, particles()] }
 * ```
 */
export function renderParticles(entity, ctx, api) {
  const { particles: pool, tints, image, anchor, size } = entity
  const [width = DEFAULT_SIZE, height = width] = size ?? []
  // One object for every particle, rather than one per particle per frame.
  const look = { image, anchor, opacity: OPAQUE, tint: undefined }

  for (let index = FIRST; index < pool.count; index++) {
    const tint = tints[pool.tint[index]]
    const opacity = particleOpacity(pool, index)

    ctx.save()
    ctx.translate(pool.x[index], -pool.y[index] - pool.z[index])

    if (image) {
      look.opacity = opacity
      look.tint = tint
      renderImage(look, ctx, api)
    } else {
      ctx.globalAlpha = opacity
      ctx.fillStyle = tint ?? DEFAULT_TINT
      ctx.fillRect(-width / HALF, -height / HALF, width, height)
    }

    ctx.restore()
  }
}
