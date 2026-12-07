import { snap } from "@inglorious/utils/vector.js"

export function infiniteLoop(render) {
  return (entity, ctx, api) => {
    const { image } = entity
    const { loop } = image || {}

    if (!loop) {
      render(entity, ctx, api)
      return
    }

    const [loopX, loopY, loopZ] = snap(loop)

    render(entity, ctx, api)

    ctx.save()
    try {
      ctx.translate(-loopX, -loopY - loopZ)
      render(entity, ctx, api)
    } finally {
      ctx.restore()
    }
  }
}
