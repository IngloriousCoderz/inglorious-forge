import { expect, test } from "vitest"

import { applySpring } from "./spring.js"

test("constant acceleration displaces a damped spring from rest", () => {
  const spring = {
    position: 0,
    velocity: 0,
    acceleration: 6,
    stiffness: 4,
    damping: 2,
  }

  expect(applySpring(spring, 1)).toEqual({ position: 1, velocity: 2 })
})

test("a spring stays where it is when no time passes", () => {
  const spring = {
    position: 2,
    velocity: -3,
    acceleration: 1,
    stiffness: 100,
    damping: 10,
  }

  expect(applySpring(spring, 0)).toEqual({ position: 2, velocity: -3 })
})

test.each([30, 120])("an undamped spring keeps its swing at %i fps", (fps) => {
  // A spring with angular frequency pi crosses zero after half a second.
  const params = { acceleration: 0, stiffness: Math.PI ** 2, damping: 0 }
  let state = { position: 0.3, velocity: 0 }

  for (let i = 0; i < fps / 2; i++) {
    state = applySpring({ ...state, ...params }, 1 / fps)
  }

  expect(state.position).toBeCloseTo(0)
  expect(state.velocity).toBeCloseTo(-0.3 * Math.PI)
})
