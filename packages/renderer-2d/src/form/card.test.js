import { expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { cardButtons, cardLayout, renderCard, veilOver } from "./card.js"

const A_CARD = { size: [400, 200], buttonSize: [100, 30], padding: 20, gap: 10 }

test("it should lay its panel out around its position", () => {
  const { left, top, width, height } = cardLayout(A_CARD)

  expect([left, top, width, height]).toEqual([-200, -100, 400, 200])
})

test("it should count depth as height, as a button does", () => {
  expect(cardLayout({ ...A_CARD, size: [400, 0, 200] }).height).toBe(200)
})

test("it should put its buttons side by side at the bottom, centred", () => {
  const { buttons } = cardLayout({ ...A_CARD, buttons: 2 })

  expect(buttons).toEqual([
    { x: -105, y: 50, width: 100, height: 30 },
    { x: 5, y: 50, width: 100, height: 30 },
  ])
})

test("it should stack a menu's buttons as wide as its inside, the last at the bottom", () => {
  const { buttons } = cardLayout({ ...A_CARD, buttons: 2, stack: true })

  expect(buttons).toEqual([
    { x: -180, y: 10, width: 360, height: 30 },
    { x: -180, y: 50, width: 360, height: 30 },
  ])
})

test("it should stack its buttons in a column, centred on the column's point", () => {
  const column = { x: 100, y: 0, width: 160 }
  const { buttons } = cardLayout({ ...A_CARD, buttons: 2, column })

  expect(buttons).toEqual([
    { x: 20, y: -35, width: 160, height: 30 },
    { x: 20, y: 5, width: 160, height: 30 },
  ])
})

test("it should make its buttons entities placed on it, one layer up, pressable", () => {
  const card = { ...A_CARD, position: [400, 0, 300], layer: 2 }
  const [ok] = cardButtons(card, [
    { id: "ok", event: "levelPlay", payload: 3, label: "Play" },
  ])

  expect(ok).toMatchObject({
    type: "Button",
    id: "ok",
    event: "levelPlay",
    payload: 3,
    label: "Play",
    layer: 3,
    // its middle, 15 above the bottom padding: y grows down on the canvas, z up
    position: [400, 0, 300 - 65],
    size: [100, 0, 30],
  })
  expect(ok.collisions.hitbox.shape).toBe("rectangle")
  expect(ok.collisions.touch.shape).toBe("rectangle")
})

test("it should give its buttons the type it is asked for", () => {
  const card = { ...A_CARD, position: [0, 0, 0] }

  expect(cardButtons(card, [{ id: "ok" }], "MenuButton")[0].type).toBe(
    "MenuButton",
  )
})

test("it should veil the whole scene", () => {
  const { hitbox, touch } = veilOver([800, 600])

  expect(hitbox).toEqual({ shape: "rectangle", size: [800, 0, 600] })
  expect(touch).toEqual(hitbox)
})

test("it should draw its panel filled and outlined", () => {
  const calls = drawing({ ...A_CARD, color: "navy", backgroundColor: "ivory" })

  expect(callsTo(calls, "fillRect")[0]).toEqual([
    "fillRect",
    -200,
    -100,
    400,
    200,
  ])
  expect(callsTo(calls, "fillStyle")[0]).toEqual(["fillStyle", "ivory"])
  expect(callsTo(calls, "strokeStyle")[0]).toEqual(["strokeStyle", "navy"])
})

test("it should write its title in bold at the top, then its text wrapped", () => {
  const calls = drawing({
    ...A_CARD,
    size: [80, 200],
    title: "Paused",
    text: "one two six ten",
    textSize: 10,
  })
  const texts = callsTo(calls, "fillText")

  expect(texts[0].slice(0, 3)).toEqual(["fillText", "Paused", 0])
  expect(callsTo(calls, "font")[0]).toEqual(["font", "bold 24px sans-serif"])
  // 40 wide inside, letters 5 wide: two words of three letters to a line
  expect(texts.slice(1).map(([, line]) => line)).toEqual(["one two", "six ten"])
})

test("it should write nothing without a title or a text", () => {
  expect(callsTo(drawing(A_CARD), "fillText")).toEqual([])
})

/** What a card asks a canvas to do. */
function drawing(entity) {
  const { calls, ctx } = createContext()

  renderCard(entity, ctx)

  return calls
}
