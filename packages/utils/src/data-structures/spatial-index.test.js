import { expect, test } from "vitest"

import {
  countNear,
  createSpatialIndex,
  findNear,
  forEachNear,
  indexPoints,
} from "./spatial-index.js"

const WIDTH = 100
const DEPTH = 50

function build(points, bucketSize = 10, index = createSpatialIndex()) {
  const x = Float64Array.from(points, ([px]) => px)
  const z = Float64Array.from(points, ([, pz]) => pz)
  return indexPoints(index, x, z, points.length, WIDTH, DEPTH, bucketSize)
}

test("it should count the points within a radius", () => {
  const index = build([
    [10, 10],
    [12, 10],
    [10, 14],
    [40, 40],
  ])

  expect(countNear(index, 10, 10, 5)).toBe(3)
  expect(countNear(index, 10, 10, 3)).toBe(2)
  expect(countNear(index, 40, 40, 1)).toBe(1)
  expect(countNear(index, 70, 20, 5)).toBe(0)
})

test("it should agree with comparing every pair", () => {
  const points = Array.from({ length: 200 }, (_, point) => [
    (point * 37) % WIDTH,
    (point * 53) % DEPTH,
  ])
  const index = build(points, 7)

  for (const [x, z] of points) {
    const expected = points.filter(
      ([px, pz]) => (px - x) ** 2 + (pz - z) ** 2 <= 8 ** 2,
    ).length
    expect(countNear(index, x, z, 8)).toBe(expected)
  }
})

test("it should stop counting at the limit", () => {
  const index = build([
    [10, 10],
    [11, 10],
    [12, 10],
  ])

  expect(countNear(index, 10, 10, 5, 2)).toBe(2)
})

test("it should name the first point that is accepted, by its place", () => {
  const index = build([
    [10, 10],
    [11, 10],
    [80, 40],
  ])

  expect(findNear(index, 10, 10, 5)).toBe(0)
  expect(findNear(index, 10, 10, 5, (point) => point !== 0)).toBe(1)
  expect(findNear(index, 10, 10, 5, (point) => point === 2)).toBe(-1)
})

test("it should keep answering about the points it was built from", () => {
  const x = Float64Array.of(10)
  const z = Float64Array.of(10)
  const index = indexPoints(createSpatialIndex(), x, z, 1, WIDTH, DEPTH, 10)
  x[0] = 90

  expect(countNear(index, 10, 10, 1)).toBe(1)
})

test("it should put points outside the area in the nearest bucket", () => {
  const index = build([
    [-5, 10],
    [WIDTH + 5, DEPTH + 5],
  ])

  expect(countNear(index, 0, 10, 6)).toBe(1)
  expect(countNear(index, WIDTH, DEPTH, 8)).toBe(1)
})

test("it should be built again, with more points or more buckets", () => {
  const index = build([[10, 10]], 50)
  build(
    [
      [10, 10],
      [12, 12],
      [90, 40],
    ],
    5,
    index,
  )

  expect(index.columns).toBe(20)
  expect(countNear(index, 10, 10, 5)).toBe(2)
  expect(countNear(index, 90, 40, 1)).toBe(1)
})

test("it should visit every point within a radius, in the same order each time", () => {
  const index = build([
    [10, 10],
    [80, 40],
    [12, 10],
    [10, 14],
  ])
  const visit = () => {
    const visited = []
    forEachNear(index, 10, 10, 5, (point) => visited.push(point))
    return visited
  }

  expect(visit().toSorted()).toStrictEqual([0, 2, 3])
  expect(visit()).toStrictEqual(visit())
})
