import { expect, test } from "vitest"

import { separateDiscs } from "./disc.js"

const WIDTH = 100
const DEPTH = 100

function discsAt(points) {
  return {
    x: Float64Array.from(points, ([x]) => x),
    z: Float64Array.from(points, ([, z]) => z),
    count: points.length,
  }
}

function closest(discs) {
  let min = Infinity
  for (let a = 0; a < discs.count; a++) {
    for (let b = a + 1; b < discs.count; b++) {
      min = Math.min(
        min,
        Math.hypot(discs.x[b] - discs.x[a], discs.z[b] - discs.z[a]),
      )
    }
  }
  return min
}

test("it should push two overlapping discs apart by half the overlap each", () => {
  const discs = discsAt([
    [40, 50],
    [46, 50],
  ])

  separateDiscs(discs, { radius: 5, width: WIDTH, depth: DEPTH })

  expect(Array.from(discs.x)).toStrictEqual([38, 48])
  expect(Array.from(discs.z)).toStrictEqual([50, 50])
})

test("it should leave discs that do not overlap where they are", () => {
  const discs = discsAt([
    [10, 10],
    [30, 10],
  ])

  separateDiscs(discs, { radius: 5, width: WIDTH, depth: DEPTH })

  expect(Array.from(discs.x)).toStrictEqual([10, 30])
})

test("it should part two discs on top of each other along x, the first to the left", () => {
  const discs = discsAt([
    [50, 50],
    [50, 50],
  ])

  separateDiscs(discs, { radius: 2, width: WIDTH, depth: DEPTH })

  expect(Array.from(discs.x)).toStrictEqual([48, 52])
})

test("it should read each disc's own radius", () => {
  const discs = discsAt([
    [40, 50],
    [50, 50],
  ])
  const radii = [8, 4]

  separateDiscs(discs, {
    radius: (disc) => radii[disc],
    largest: 8,
    width: WIDTH,
    depth: DEPTH,
  })

  expect(discs.x[1] - discs.x[0]).toBeCloseTo(12)
})

test("it should ignore skipped discs and add up how far the others moved", () => {
  const discs = discsAt([
    [40, 50],
    [46, 50],
    [43, 50],
  ])
  const moved = { dx: new Float64Array(3), dz: new Float64Array(3) }

  separateDiscs(discs, {
    radius: 5,
    width: WIDTH,
    depth: DEPTH,
    skip: (disc) => disc === 2,
    moved,
  })

  expect(Array.from(discs.x)).toStrictEqual([38, 48, 43])
  expect(Array.from(moved.dx)).toStrictEqual([-2, 2, 0])
})

test("it should keep discs inside the area", () => {
  const discs = discsAt([
    [1, 50],
    [3, 50],
  ])

  separateDiscs(discs, { radius: 3, width: WIDTH, depth: DEPTH })

  expect(discs.x[0]).toBeGreaterThanOrEqual(0)
})

test("it should settle a crowd over a few steps", () => {
  const points = Array.from({ length: 40 }, (_, disc) => [
    50 + ((disc * 7) % 11) - 5,
    50 + ((disc * 5) % 13) - 6,
  ])
  const discs = discsAt(points)

  for (let step = 0; step < 100; step++) {
    separateDiscs(discs, { radius: 4, width: WIDTH, depth: DEPTH })
  }

  expect(closest(discs)).toBeGreaterThan(8 * 0.9)
})

test("it should do nothing with no discs or no size", () => {
  const none = discsAt([])
  const points = discsAt([
    [50, 50],
    [50, 50],
  ])

  separateDiscs(none, { radius: 5, width: WIDTH, depth: DEPTH })
  separateDiscs(points, {
    radius: () => 0,
    largest: 0,
    width: WIDTH,
    depth: DEPTH,
  })

  expect(Array.from(points.x)).toStrictEqual([50, 50])
})
