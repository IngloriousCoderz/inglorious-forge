import { afterEach, beforeEach, expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { additively, drawGlow, glowSprite } from "./glow.js"

let painted
let previous

// An OffscreenCanvas that remembers what was painted on it.
class FakeSurface {
  constructor(width, height) {
    this.width = width
    this.height = height
    this.ops = []
    painted.push(this)
  }

  getContext() {
    const { ops } = this
    return {
      set fillStyle(value) {
        ops.push(["fillStyle", value])
      },
      set globalCompositeOperation(value) {
        ops.push(["globalCompositeOperation", value])
      },
      createRadialGradient: (...args) => ({
        args,
        stops: [],
        addColorStop(offset, color) {
          this.stops.push([offset, color])
        },
      }),
      fillRect: (...args) => ops.push(["fillRect", ...args]),
    }
  }
}

beforeEach(() => {
  painted = []
  previous = globalThis.OffscreenCanvas
  globalThis.OffscreenCanvas = FakeSurface
})

afterEach(() => {
  globalThis.OffscreenCanvas = previous
})

test("it should make one sprite per colour and size, and keep it", () => {
  const { ctx } = createContext()

  const first = glowSprite(ctx, "teal", 10)
  const again = glowSprite(ctx, "teal", 10)
  glowSprite(ctx, "coral", 10)
  glowSprite(ctx, "teal", 12)

  expect(again).toBe(first)
  expect(painted).toHaveLength(3)
})

test("it should share a sprite between radii in the same whole pixel", () => {
  const { ctx } = createContext()

  expect(glowSprite(ctx, "teal", 9.2)).toBe(glowSprite(ctx, "teal", 9.8))
  expect(painted[0].width).toBe(20)
})

test("it should keep sprites apart for different contexts", () => {
  const one = createContext().ctx
  const other = createContext().ctx

  expect(glowSprite(one, "teal", 10)).not.toBe(glowSprite(other, "teal", 10))
})

test("it should paint white and then recolour, so any CSS colour works", () => {
  const { ctx } = createContext()

  const sprite = glowSprite(ctx, "hsl(170 80% 60%)", 10)

  const [gradientFill, , composite, colourFill] = sprite.ops
  expect(gradientFill[1].stops.at(0)).toEqual([0, "rgba(255, 255, 255, 1)"])
  expect(gradientFill[1].stops.at(-1)).toEqual([1, "rgba(255, 255, 255, 0)"])
  expect(composite).toEqual(["globalCompositeOperation", "source-in"])
  expect(colourFill).toEqual(["fillStyle", "hsl(170 80% 60%)"])
})

test("it should draw the halo centred on the point, at its exact radius", () => {
  const { calls, ctx } = createContext()

  drawGlow(ctx, 50, -40, 9.5, "teal")

  const [[, , x, y, width, height]] = callsTo(calls, "drawImage")
  expect([x, y, width, height]).toEqual([40.5, -49.5, 19, 19])
})

test("it should dim by its opacity and give the alpha back", () => {
  const { calls, ctx } = createContext()
  ctx.globalAlpha = 0.8

  drawGlow(ctx, 0, 0, 10, "teal", 0.5)

  expect(callsTo(calls, "globalAlpha").slice(1)).toEqual([
    ["globalAlpha", 0.4],
    ["globalAlpha", 0.8],
  ])
})

test("it should add light while drawing additively, then put the context back", () => {
  const { ctx } = createContext()
  let during

  additively(ctx, () => {
    during = ctx.globalCompositeOperation
  })

  expect(during).toBe("lighter")
  expect(ctx.globalCompositeOperation).toBe("source-over")
})
