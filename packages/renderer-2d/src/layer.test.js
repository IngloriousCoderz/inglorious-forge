import { afterEach, expect, test } from "vitest"

import { createSurface, prerender } from "./layer.js"

const previous = {
  OffscreenCanvas: globalThis.OffscreenCanvas,
  document: globalThis.document,
}

afterEach(() => {
  globalThis.OffscreenCanvas = previous.OffscreenCanvas
  globalThis.document = previous.document
})

test("it should paint once and hand the surface back", () => {
  const context = {}
  globalThis.OffscreenCanvas = class {
    constructor(width, height) {
      Object.assign(this, { width, height })
    }
    getContext = () => context
  }
  let paints = 0

  const layer = prerender(80, 60, (ctx) => {
    paints++
    expect(ctx).toBe(context)
  })

  expect(paints).toBe(1)
  expect([layer.width, layer.height]).toEqual([80, 60])
})

test("it should fall back to a canvas element without OffscreenCanvas", () => {
  globalThis.OffscreenCanvas = undefined
  globalThis.document = { createElement: (tag) => ({ tag }) }

  expect(createSurface(32, 16)).toEqual({
    tag: "canvas",
    width: 32,
    height: 16,
  })
})
