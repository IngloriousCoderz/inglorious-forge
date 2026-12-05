import { v } from "@inglorious/utils/v.js"
import { expect, test } from "vitest"

import { alignmentSteering } from "./alignment.js"
import { avoidWallsSteering } from "./avoid-walls.js"
import { cohesionSteering } from "./cohesion.js"
import { separationSteering } from "./separation.js"

const boid = (x, z, velocity = v(0, 0, 0)) => ({
  maxAcceleration: 10,
  position: v(x, 0, z),
  velocity,
})

test("separation pushes away from close neighbors, harder when closer", () => {
  const entity = boid(0, 0)
  const near = separationSteering(entity, [entity, boid(10, 0)], {
    decayCoefficient: 100,
  })
  const nearer = separationSteering(entity, [boid(5, 0)], {
    decayCoefficient: 100,
  })

  expect(near).toStrictEqual({ linear: v(-1, 0, 0) })
  expect(nearer).toStrictEqual({ linear: v(-4, 0, 0) })
})

test("separation is capped at maxAcceleration per neighbor", () => {
  expect(separationSteering(boid(0, 0), [boid(0, 1)])).toStrictEqual({
    linear: v(0, 0, -10),
  })
})

test("separation ignores neighbors beyond the threshold", () => {
  expect(separationSteering(boid(0, 0), [boid(60, 0)])).toBeNull()
})

test("cohesion seeks the neighbors' center of mass", () => {
  const entity = boid(0, 0)

  expect(
    cohesionSteering(entity, [entity, boid(10, 0), boid(10, 20)]),
  ).toStrictEqual({
    linear: v(10, 0, 10).map((c) => (c / Math.SQRT2 / 10) * 10),
  })
  expect(cohesionSteering(entity, [entity])).toBeNull()
})

test("alignment matches the neighbors' average velocity", () => {
  const entity = boid(0, 0)
  const steering = alignmentSteering(
    entity,
    [boid(10, 0, v(2, 0, 0)), boid(0, 10, v(0, 0, 2))],
    { timeToTarget: 1 },
  )

  expect(steering).toStrictEqual({ linear: v(1, 0, 1) })
})

test("avoid walls ignores a clear way ahead", () => {
  const entity = boid(400, 300, v(10, 0, 0))

  expect(avoidWallsSteering(entity, [800, 600])).toBeNull()
})

test("avoid walls brakes before a wall ahead", () => {
  // The ray hits x = 800; the point to seek is 50 inside it, at x = 750,
  // behind the entity.
  const steering = avoidWallsSteering(boid(770, 300, v(10, 0, 0)), [800, 600])

  expect(steering).toStrictEqual({ linear: v(-10, 0, 0) })
})

test("avoid walls turns along a wall it is heading into", () => {
  // The ray hits x = 800 at z = 350; the point to seek is at (750, 350).
  const steering = avoidWallsSteering(boid(750, 300, v(10, 0, 10)), [800, 600])

  expect(steering.linear[0]).toBeCloseTo(0)
  expect(steering.linear[2]).toBeCloseTo(10)
})

test("avoid walls picks the wall hit first", () => {
  const entity = boid(780, 590, v(10, 0, 1))
  const steering = avoidWallsSteering(entity, [800, 600])

  expect(steering.linear[0]).toBeLessThan(0)
})
