import { afterEach, beforeEach, expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { paintPixels, pixelSheet, pixelSprite } from "./pixels.js"

const PALETTE = { A: "teal", B: "coral" }

let surfaces
let previous

beforeEach(() => {
  surfaces = []
  previous = globalThis.OffscreenCanvas
  globalThis.OffscreenCanvas = class {
    constructor(width, height) {
      Object.assign(this, { width, height }, createContext())
      surfaces.push(this)
    }
    getContext() {
      return this.ctx
    }
  }
})

afterEach(() => {
  globalThis.OffscreenCanvas = previous
})

test("it should paint one rectangle per run, setting the colour only when it changes", () => {
  const { ctx, calls } = createContext()

  paintPixels(ctx, ["AAB", "AA."], PALETTE, 10, 20, 2)

  expect([...calls]).toStrictEqual([
    ["fillStyle", "teal"],
    ["fillRect", 10, 20, 4, 2],
    ["fillStyle", "coral"],
    ["fillRect", 14, 20, 2, 2],
    ["fillStyle", "teal"],
    ["fillRect", 10, 22, 4, 2],
  ])
})

test("it should paint a sprite on a surface sized to the art and scale", () => {
  const sprite = pixelSprite(["A..", "AAA"], PALETTE, 3)

  expect([sprite.width, sprite.height]).toStrictEqual([9, 6])
  expect(callsTo(sprite.calls, "fillRect")).toStrictEqual([
    ["fillRect", 0, 0, 3, 3],
    ["fillRect", 0, 3, 9, 3],
  ])
})

test("it should lay frames side by side as tiles of the largest frame", () => {
  const sheet = pixelSheet([["AA", "AA"], ["BBBB"]], PALETTE, 2)

  expect(sheet.imageSize).toStrictEqual([16, 4])
  expect(sheet.tileSize).toStrictEqual([8, 4])
  expect([sheet.surface.width, sheet.surface.height]).toStrictEqual([16, 4])
})

test("it should stand a smaller frame on the bottom of its tile, centred", () => {
  const sheet = pixelSheet([["AAAA", "AAAA", "AAAA"], ["BB"]], PALETTE)

  // The second tile starts at x 4; a 2-wide frame in a 4-wide tile is 1 in.
  expect(callsTo(sheet.surface.calls, "fillRect").at(-1)).toStrictEqual([
    "fillRect",
    5,
    2,
    2,
    1,
  ])
})

test("it should paint nothing for a fully transparent frame", () => {
  const sprite = pixelSprite(["..", "  "], PALETTE)

  expect([sprite.width, sprite.height]).toStrictEqual([2, 2])
  expect(callsTo(sprite.calls, "fillRect")).toStrictEqual([])
})
