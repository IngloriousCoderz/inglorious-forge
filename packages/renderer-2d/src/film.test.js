import {
  createFilm,
  createTitleCard,
  cut,
  film,
  showTitleCard,
  titleCard,
} from "@inglorious/engine/behaviors/film.js"
import { expect, test } from "vitest"

import { drawShot, renderFilm, renderTitleCard } from "./film.js"
import { callsTo, createContext } from "./test/canvas.js"

const GAME_SIZE = [1280, 720]

/** A picture of the given size: a canvas is ready as soon as it exists. */
function picture(width, height) {
  return { width, height }
}

function apiWith(images = {}) {
  return {
    getEntity: (id) => (id === "game" ? { size: GAME_SIZE } : undefined),
    getType: () => ({ get: (id) => images[id] }),
  }
}

test("it should cover the frame and crop what overflows, centred by default", () => {
  const { ctx, calls } = createContext()

  drawShot(ctx, picture(1600, 900), 800, 300)

  // 1600×900 scaled by 0.5 to fill the width is 800×450: 150 overflow, half each side.
  expect(calls.box).toStrictEqual({
    left: 0,
    right: 800,
    top: -375,
    bottom: 75,
  })
  expect(callsTo(calls, "rect")).toStrictEqual([["rect", 0, -300, 800, 300]])
  expect(callsTo(calls, "clip")).toHaveLength(1)
})

test("it should keep the focus point of the picture on the same point of the frame", () => {
  const { ctx, calls } = createContext()

  drawShot(ctx, picture(1600, 900), 800, 300, 1, [0.5, 0])

  // Focused on the bottom edge: the picture's bottom sits on the frame's.
  expect(calls.box.bottom).toBe(0)
  expect(calls.box.top).toBe(-450)
})

test("it should push in on the focus point, leaving it where it was", () => {
  const { ctx, calls, at } = createContext()
  let focusOnCanvas
  const spy = {
    ...ctx,
    drawImage: (...args) => {
      focusOnCanvas = at([200, -75])
      ctx.drawImage(...args)
    },
  }

  drawShot(spy, picture(800, 300), 800, 300, 1.5, [0.25, 0.25])

  expect(focusOnCanvas).toStrictEqual([200, -75])
  expect(calls.box.right - calls.box.left).toBe(1200)
})

test("it should draw black and nothing else while there is no shot", () => {
  const { ctx, calls } = createContext()

  renderFilm(createFilm(), ctx, apiWith())

  expect(callsTo(calls, "fillRect")).toStrictEqual([
    ["fillRect", 0, -720, 1280, 720],
  ])
  expect(callsTo(calls, "drawImage")).toHaveLength(0)
})

test("it should draw the shot over black as visible as the cut allows", () => {
  const { ctx, calls } = createContext()
  const entity = createFilm({ cutSeconds: 1 })
  cut(entity, "bedroom")
  film().update(entity, 0.25)

  renderFilm(entity, ctx, apiWith({ bedroom: picture(1280, 720) }))

  expect(callsTo(calls, "globalAlpha")).toStrictEqual([["globalAlpha", 0.25]])
  expect(callsTo(calls, "drawImage")).toHaveLength(1)
  expect(ctx.globalAlpha).toBe(1)
})

test("it should fill its own frame when it has a size", () => {
  const { ctx, calls } = createContext()
  const entity = createFilm({ size: [1280, 400] })
  cut(entity, "bedroom")
  film().update(entity, 1)

  renderFilm(entity, ctx, apiWith({ bedroom: picture(1280, 720) }))

  expect(callsTo(calls, "rect")).toStrictEqual([["rect", 0, -400, 1280, 400]])
})

test("it should show black for a shot not loaded yet", () => {
  const { ctx, calls } = createContext()
  const entity = createFilm()
  cut(entity, "bedroom")
  film().update(entity, 1)

  const loading = { complete: false, naturalWidth: 0 }
  renderFilm(entity, ctx, apiWith({ bedroom: loading }))

  expect(callsTo(calls, "drawImage")).toHaveLength(0)
})

test("it should draw nothing while no title card shows", () => {
  const { ctx, calls } = createContext()

  renderTitleCard(createTitleCard(), ctx, apiWith())

  expect(calls).toHaveLength(0)
})

test("it should draw the title over a band across the game, fading as the card does", () => {
  const { ctx, calls } = createContext()
  const entity = createTitleCard({ position: [640, 400, 0], size: 50 })
  showTitleCard(entity, "Life #3")
  titleCard().update(entity, 0.125)

  renderTitleCard(entity, ctx, apiWith())

  expect(callsTo(calls, "globalAlpha")).toStrictEqual([["globalAlpha", 0.5]])
  expect(callsTo(calls, "fillRect")).toStrictEqual([
    ["fillRect", -640, -50, 1280, 100],
  ])
  expect(callsTo(calls, "font")).toStrictEqual([
    ["font", "bold 50px sans-serif"],
  ])
  expect(callsTo(calls, "fillText")).toStrictEqual([
    ["fillText", "Life #3", 0, 0],
  ])
})

test("it should draw the subtitle smaller under the title, without a band if asked", () => {
  const { ctx, calls } = createContext()
  const entity = createTitleCard({ size: 50, shade: null, font: "monospace" })
  showTitleCard(entity, "Life #3", "Age 18")
  titleCard().update(entity, 1)

  renderTitleCard(entity, ctx, apiWith())

  // Title 50, gap 10, subtitle 20: 80 in all, centred on the position.
  expect(callsTo(calls, "fillRect")).toHaveLength(0)
  expect(callsTo(calls, "font")).toStrictEqual([
    ["font", "bold 50px monospace"],
    ["font", "20px monospace"],
  ])
  expect(callsTo(calls, "fillText")).toStrictEqual([
    ["fillText", "Life #3", 0, -15],
    ["fillText", "Age 18", 0, 30],
  ])
})
