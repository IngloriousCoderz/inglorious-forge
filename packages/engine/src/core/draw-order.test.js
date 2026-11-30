import { expect, test } from "vitest"

import { drawOrder } from "./draw-order.js"

test("a higher layer is drawn later, wherever it is", () => {
  const veil = { layer: 2, position: [0, 0, 0] }
  const button = { layer: 3, position: [400, 0, 500] }

  expect([button, veil].toSorted(drawOrder)).toEqual([veil, button])
})

test("within a layer, the front of the scene (low z) is drawn later", () => {
  const back = { position: [0, 0, 500] }
  const front = { position: [0, 0, 100] }

  expect([front, back].toSorted(drawOrder)).toEqual([back, front])
})
