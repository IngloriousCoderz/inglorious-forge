import { v } from "@inglorious/utils/v.js"
import { expect, test } from "vitest"

import { arrive } from "./arrive.js"
import { seek, seekSteering } from "./seek.js"
import { blend, integrate, prioritize } from "./steering.js"

test("seekSteering asks for full acceleration towards the target", () => {
  const entity = { maxAcceleration: 10, position: v(0, 0, 0) }

  expect(seekSteering(entity, { position: v(0, 0, 5) })).toStrictEqual({
    linear: v(0, 0, 10),
  })
})

test("integrate applies acceleration, caps speed and turns where it goes", () => {
  const entity = { maxSpeed: 5, position: v(0, 0, 0), velocity: v(3, 0, 0) }

  expect(integrate(entity, { linear: v(0, 0, 4) }, 1)).toStrictEqual({
    acceleration: v(0, 0, 4),
    velocity: v(3, 0, 4),
    position: v(3, 0, 6),
    orientation: Math.atan2(4, 3),
  })
  expect(integrate(entity, { linear: v(0, 0, 40) }, 1).velocity).toStrictEqual(
    v(0, 0, 40).map((c, i) => [3, 0, 40][i] * (5 / Math.hypot(3, 40))),
  )
})

test("integrate applies angular acceleration", () => {
  const entity = { position: v(0, 0, 0), orientation: 0, angularSpeed: 1 }

  expect(integrate(entity, { angular: 2 }, 1)).toStrictEqual({
    angularSpeed: 3,
    orientation: 4,
  })
})

test("integrate leaves the entity alone without steering", () => {
  const entity = { position: v(0, 0, 0), velocity: v(1, 0, 0) }

  expect(integrate(entity, null, 1)).toBe(entity)
})

test("seek is its steering integrated", () => {
  const entity = { maxAcceleration: 10, maxSpeed: 100, position: v(0, 0, 0) }
  const target = { position: v(3, 0, 4) }

  expect(seek(entity, target, 0.1)).toStrictEqual(
    integrate(entity, seekSteering(entity, target), 0.1),
  )
})

test("arrive leaves the entity alone within the target radius", () => {
  const entity = { maxSpeed: 10, position: v(0, 0, 0), velocity: v(1, 0, 0) }

  expect(arrive(entity, { position: v(0.5, 0, 0) }, 1)).toBe(entity)
})

test("blend weighs steerings and caps the sum", () => {
  const entity = { maxAcceleration: 10, maxAngularAcceleration: 1 }

  expect(
    blend(entity, [
      [{ linear: v(2, 0, 0) }, 2],
      [null, 5],
      [{ linear: v(0, 0, 3), angular: 3 }, 1],
    ]),
  ).toStrictEqual({ linear: v(4, 0, 3), angular: 1 })

  expect(blend(entity, [[{ linear: v(100, 0, 0) }, 1]]).linear).toStrictEqual(
    v(10, 0, 0),
  )
})

test("blend of nothing is nothing", () => {
  expect(blend({}, [[null, 1]])).toBeNull()
})

test("prioritize returns the first steering above epsilon", () => {
  const urgent = { linear: v(0.01, 0, 0) }
  const next = { linear: v(5, 0, 0) }

  expect(prioritize([null, urgent, next])).toBe(next)
  expect(prioritize([urgent, null])).toBeNull()
  expect(prioritize([next, urgent])).toBe(next)
})
