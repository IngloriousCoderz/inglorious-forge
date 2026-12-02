import { augmentType } from "@inglorious/store/types.js"
import { v } from "@inglorious/utils/v.js"
import { expect, test } from "vitest"

import { sceneDrag } from "./scene-drag.js"

const api = {}

function build() {
  const strokes = []
  const type = augmentType([
    {
      sceneDrag(entity, { from, to }) {
        if (!entity.frozen) strokes.push([from[0], to[0]])
      },
    },
    sceneDrag(),
  ])
  const entity = {}
  type.create(entity, null, api)
  return { type, entity, strokes }
}

test("it should drag with the mouse, from a press on the scene to letting go", () => {
  const { type, entity, strokes } = build()

  type.mouseMove(entity, v(0, 0, 0), api)
  type.scenePress(entity, v(10, 0, 0), api)
  type.mouseMove(entity, v(20, 0, 0), api)
  type.mouseMove(entity, v(30, 0, 0), api)
  type.mouseUp(entity, v(30, 0, 0), api)
  type.mouseMove(entity, v(40, 0, 0), api)

  expect(strokes).toEqual([
    [10, 20],
    [20, 30],
  ])
  expect(entity.dragging).toBe(false)
  expect(entity.pointer).toEqual(v(40, 0, 0)) // the mouse is still there
})

test("it should drag with the first finger only, and lose the pointer when it lifts", () => {
  const { type, entity, strokes } = build()

  type.sceneTouchStart(entity, v(10, 0, 0), api)
  type.touchMove(entity, { index: 1, position: v(99, 0, 0) }, api)
  type.touchMove(entity, { index: 0, position: v(20, 0, 0) }, api)
  type.touchEnd(entity, { index: 1 }, api)
  expect(entity.dragging).toBe(true)
  type.touchEnd(entity, { index: 0 }, api)

  expect(strokes).toEqual([[10, 20]])
  expect(entity.dragging).toBe(false)
  expect(entity.pointer).toBe(null)
})

test("it should leave the game to refuse a drag", () => {
  const { type, entity, strokes } = build()
  entity.frozen = true

  type.scenePress(entity, v(10, 0, 0), api)
  type.mouseMove(entity, v(20, 0, 0), api)

  expect(strokes).toEqual([])
  expect(entity.pointer).toEqual(v(20, 0, 0))
})
