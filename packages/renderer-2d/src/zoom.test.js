import { v } from "@inglorious/utils/v.js"
import { expect, test } from "vitest"

import { createContext } from "./test/canvas.js"
import { zoomOn } from "./zoom.js"

const SIZE = [800, 600]

test("it should leave the frame as it is when not close", () => {
  const { ctx, at } = createContext()

  zoomOn(ctx, SIZE, v(100, 0, 50), 4, 0)

  expect(at([0, 0])).toStrictEqual([0, 0])
  expect(at([800, -600])).toStrictEqual([800, -600])
})

test("it should put the point in the middle of the frame, zoomed, when close", () => {
  const { ctx, at } = createContext()

  zoomOn(ctx, SIZE, v(100, 0, 50), 4, 1)

  expect(at([100, -50])).toStrictEqual([400, -300])
  expect(at([110, -50])).toStrictEqual([440, -300])
})

test("it should count height and depth alike, as the renderer does", () => {
  const { ctx, at } = createContext()

  zoomOn(ctx, SIZE, v(100, 20, 30), 2, 1)

  expect(at([100, -50])).toStrictEqual([400, -300])
})

test("it should ease between the two, halfway at half closeness", () => {
  const { ctx, at } = createContext()

  zoomOn(ctx, SIZE, v(100, 0, 50), 3, 0.5)

  const [x, y] = at([100, -50])
  expect(x).toBeCloseTo(250)
  expect(y).toBeCloseTo(-175)
})
