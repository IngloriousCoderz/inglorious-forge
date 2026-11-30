import { expect, test, vi } from "vitest"

import {
  burst,
  createParticles,
  emitBurst,
  particleOpacity,
  particles,
} from "./particles.js"

/** Every particle alive, as plain objects, to look at in a test. */
function alive(entity) {
  const pool = entity.particles
  return Array.from({ length: pool.count }, (_, index) => ({
    x: pool.x[index],
    y: pool.y[index],
    z: pool.z[index],
    vy: pool.vy[index],
    ay: pool.ay[index],
    ax: pool.ax[index],
    age: pool.age[index],
    life: pool.life[index],
    tint: entity.tints[pool.tint[index]],
  }))
}

function step(entity, dt) {
  particles().update(entity, dt)
}

test("it should make an entity holding an empty pool of particles", () => {
  const entity = createParticles({ id: "debris", capacity: 8, layer: 2 })

  expect(entity.id).toBe("debris")
  expect(entity.type).toBe("Particles")
  expect(entity.layer).toBe(2)
  expect(entity.particles.count).toBe(0)
  expect(entity.particles.capacity).toBe(8)
  expect(entity.position).toStrictEqual([0, 0, 0])
})

test("it should send a burst to the particles entity it names", () => {
  const api = { notify: vi.fn() }

  emitBurst(api, { into: "sparks", count: 3 })
  emitBurst(api, { count: 2 })

  expect(api.notify).toHaveBeenNthCalledWith(1, "#sparks:particlesBurst", {
    count: 3,
  })
  expect(api.notify).toHaveBeenNthCalledWith(2, "#particles:particlesBurst", {
    count: 2,
  })
})

test("it should take a burst through its event", () => {
  const entity = createParticles()

  particles().particlesBurst(entity, { count: 5 })

  expect(entity.particles.count).toBe(5)
})

test("it should emit one particle per count, a single one by default", () => {
  const entity = createParticles()

  burst(entity, { count: 64, position: [10, 20, 0] })
  burst(entity, { position: [0, 0, 0] })

  expect(entity.particles.count).toBe(65)
})

test("it should emit only as many particles as there is room for", () => {
  const entity = createParticles({ capacity: 10 })

  burst(entity, { count: 64 })

  expect(entity.particles.count).toBe(10)
})

test("it should emit particles within the spread of the position", () => {
  const entity = createParticles()

  burst(entity, { count: 200, position: [100, 100, 0], spread: [5, 5, 0] })

  for (const particle of alive(entity)) {
    expect(Math.abs(particle.x - 100)).toBeLessThanOrEqual(5)
    expect(Math.abs(particle.y - 100)).toBeLessThanOrEqual(5)
    expect(particle.z).toBe(0)
  }
})

test("it should emit particles all over the box when spread allows it", () => {
  const entity = createParticles()

  burst(entity, { count: 200, position: [0, 0, 0], spread: [10, 10, 0] })

  const xs = alive(entity).map(({ x }) => x)
  const ys = alive(entity).map(({ y }) => y)
  expect(Math.min(...xs)).toBeLessThan(-9)
  expect(Math.max(...xs)).toBeGreaterThan(9)
  expect(Math.min(...ys)).toBeLessThan(-9)
  expect(Math.max(...ys)).toBeGreaterThan(9)
})

test("it should give each particle its own lifetime within the range", () => {
  const entity = createParticles()

  burst(entity, { count: 200, lifetime: [0.5, 1] })

  const lives = alive(entity).map(({ life }) => life)
  expect(Math.min(...lives)).toBeGreaterThanOrEqual(0.5)
  expect(Math.max(...lives)).toBeLessThanOrEqual(1)
  expect(new Set(lives).size).toBeGreaterThan(1)
})

test("it should keep each acceleration within its axis range", () => {
  const entity = createParticles()

  burst(entity, {
    count: 200,
    acceleration: [
      [-15, 0, 0],
      [15, 80, 0],
    ],
  })

  for (const { ax, ay } of alive(entity)) {
    expect(ax).toBeGreaterThanOrEqual(-15)
    expect(ax).toBeLessThanOrEqual(15)
    expect(ay).toBeGreaterThanOrEqual(0)
    expect(ay).toBeLessThanOrEqual(80)
  }
})

test("it should start a particle at rest and newborn", () => {
  const entity = createParticles()

  burst(entity, { count: 10, position: [0, 0, 0] })

  for (const { vy, age } of alive(entity)) {
    expect(vy).toBe(0)
    expect(age).toBe(0)
  }
})

test("it should keep one copy of each colour, shared by its particles", () => {
  const entity = createParticles()

  burst(entity, { count: 2, tint: "red" })
  burst(entity, { count: 2, tint: "blue" })
  burst(entity, { count: 1, tint: "red" })

  expect(entity.tints).toStrictEqual(["red", "blue"])
  expect(alive(entity).map(({ tint }) => tint)).toStrictEqual([
    "red",
    "red",
    "blue",
    "blue",
    "red",
  ])
})

test("a particle should fall as its acceleration acts on it", () => {
  const entity = createParticles()
  burst(entity, {
    position: [100, 100, 0],
    acceleration: [
      [0, 80],
      [0, 80],
    ],
  })

  step(entity, 0.5)

  const [particle] = alive(entity)
  expect(particle.vy).toBeCloseTo(40)
  expect(particle.y).toBeCloseTo(120)
  expect(particle.x).toBe(100)
})

test("a particle should fade from its opacity to nothing over its lifetime", () => {
  const entity = createParticles()
  burst(entity, { opacity: 0.4 })

  step(entity, 0.25)
  expect(particleOpacity(entity.particles, 0)).toBeCloseTo(0.3)

  step(entity, 0.25)
  expect(particleOpacity(entity.particles, 0)).toBeCloseTo(0.2)
})

test("a particle should leave the pool once its life is up", () => {
  const entity = createParticles()
  burst(entity, { count: 1, lifetime: [1, 1] })
  burst(entity, { count: 1, lifetime: [3, 3] })

  step(entity, 2)

  expect(entity.particles.count).toBe(1)
  expect(alive(entity)[0].life).toBe(3)
})

test("every particle should move once a frame, even when another one leaves", () => {
  const entity = createParticles()
  burst(entity, { count: 1, lifetime: [1, 1], velocity: [0, 10, 0] })
  burst(entity, { count: 2, lifetime: [5, 5], velocity: [0, 10, 0] })

  step(entity, 1)

  expect(alive(entity).map(({ y }) => y)).toStrictEqual([10, 10])
})
