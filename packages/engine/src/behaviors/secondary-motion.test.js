import { createStore } from "@inglorious/store/store.js"
import { expect, test } from "vitest"

import { createGame } from "../test.js"
import { modernControls } from "./controls/dynamic/modern.js"
import { secondaryMotion } from "./secondary-motion.js"

test("each part lags behind its own movement, starting on the same frame", () => {
  const game = createGame({
    types: { Robot: [modernControls(), secondaryMotion()] },
    entities: {
      game: { type: "Game" },
      left: { type: "Robot", playerId: "a" },
      right: { type: "Robot", playerId: "b" },
    },
  })

  game.notify("moveRight", { playerId: "b" }).step()

  expect(game.entity("left").secondary).toEqual({
    angle: 0,
    angularVelocity: 0,
  })
  expect(game.entity("right").secondary.angle).toBeLessThan(0)
  expect(game.entity("right").acceleration[0]).toBe(500)

  game.notify("moveLeft", { playerId: "a" }).step()
  expect(game.entity("left").secondary.angle).toBeGreaterThan(0)
})

test("the spring starts from rest again after a DevTools reset", () => {
  const store = createStore({
    types: { Robot: [secondaryMotion()] },
    entities: { robot: { type: "Robot", acceleration: [300, 0, 0] } },
  })
  store.notify("update", 0.1)
  const firstFrame = store.getEntity("robot").secondary
  expect(firstFrame.angle).toBeLessThan(0)

  store.reset()
  store.notify("update", 0.1)
  expect(store.getEntity("robot").secondary).toEqual(firstFrame)
})

test("without acceleration the part swings past upright and settles", () => {
  const type = secondaryMotion()({})
  const entity = { acceleration: [300, 0, 0] }
  type.create(entity)
  type.update(entity, 0.1)

  delete entity.acceleration
  type.update(entity, 0.1)
  expect(entity.secondary.angle).toBeLessThan(0)
  for (let i = 0; i < 4; i++) type.update(entity, 0.1)
  expect(entity.secondary.angle).toBeGreaterThan(0)

  for (let i = 0; i < 12; i++) type.update(entity, 0.25)
  expect(entity.secondary.angle).toBeCloseTo(0)
  expect(entity.secondary.angularVelocity).toBeCloseTo(0)
})

test.each([-1, 1])(
  "a stop limits the tilt and releases immediately (%i)",
  (sign) => {
    const type = secondaryMotion({ maxAngle: 0.2 })({})
    const entity = { acceleration: [sign * 1000, 0, 0] }
    type.create(entity)
    type.update(entity, 0.25)
    expect(entity.secondary.angle).toBe(-sign * 0.2)

    entity.acceleration = [0, 0, 500]
    type.update(entity, 1 / 60)
    expect(Math.abs(entity.secondary.angle)).toBeLessThan(0.2)
  },
)

test.each([30, 120])("an undamped spring keeps its swing at %i fps", (fps) => {
  // A spring with angular frequency pi crosses upright after half a second.
  const type = secondaryMotion({ stiffness: Math.PI ** 2, damping: 0 })({})
  const entity = { secondary: { angle: 0.3, angularVelocity: 0 } }
  type.create(entity)

  for (let i = 0; i < fps / 2; i++) type.update(entity, 1 / fps)

  expect(entity.secondary.angle).toBeCloseTo(0)
  expect(entity.secondary.angularVelocity).toBeCloseTo(-0.3 * Math.PI)
})
