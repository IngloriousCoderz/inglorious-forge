import {
  burst,
  createParticles,
} from "@inglorious/engine/behaviors/particles.js"
import { expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { renderParticles } from "./particles.js"

const loaded = {
  id: "spark",
  complete: true,
  naturalWidth: 2,
  naturalHeight: 2,
}
const api = { getType: () => ({ get: () => loaded }) }

test("it should draw a square of its size where each particle is", () => {
  const entity = createParticles({ size: [4, 4, 0] })
  burst(entity, { count: 1, position: [10, 20, 0], tint: "red" })
  const { calls, ctx } = createContext()

  renderParticles(entity, ctx, api)

  expect(calls.box).toStrictEqual({ left: 8, right: 12, top: -22, bottom: -18 })
  expect(callsTo(calls, "fillStyle")).toStrictEqual([["fillStyle", "red"]])
})

test("it should draw nothing when there are no particles", () => {
  const { calls, ctx } = createContext()

  renderParticles(createParticles(), ctx, api)

  expect(calls).toStrictEqual([])
})

test("it should fade a particle as it ages", () => {
  const entity = createParticles()
  burst(entity, { count: 1, opacity: 0.8, lifetime: [1, 1] })
  entity.particles.age[0] = 0.5
  const { calls, ctx } = createContext()

  renderParticles(entity, ctx, api)

  expect(callsTo(calls, "globalAlpha")[0][1]).toBeCloseTo(0.4)
})

test("it should draw the entity's image for each particle, in its colour", () => {
  const entity = createParticles({ image: { id: "spark", imageSize: [2, 2] } })
  burst(entity, { count: 3 })
  const { calls, ctx } = createContext()

  renderParticles(entity, ctx, api)

  expect(callsTo(calls, "drawImage")).toHaveLength(3)
  expect(callsTo(calls, "fillRect")).toHaveLength(0)
})
