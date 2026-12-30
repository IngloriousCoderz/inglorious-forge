import { expect, test } from "vitest"

import { rendering } from "./rendering-behavior.js"

/** A canvas that records what was drawn on it, so the last thing drawn can be asked. */
function createCanvas() {
  const operations = []
  const listeners = new Map()

  const ctx = {
    fillStyle: undefined,
    fillRect() {
      operations.push(`fillRect(${ctx.fillStyle})`)
    },
  }

  const canvas = {
    style: {},
    width: 320,
    height: 240,
    operations,
    ctx,
    listeners,
    addEventListener: (name, handler) => listeners.set(name, handler),
    removeEventListener(name, handler) {
      if (listeners.get(name) === handler) listeners.delete(name)
    },
    getContext: () => ctx,
  }

  return canvas
}

const api = (game) => ({
  getEntity: (id) => (id === "game" ? game : undefined),
})

test("it should stop showing a game that has quit", () => {
  const canvas = createCanvas()
  const behaviour = rendering(canvas)

  behaviour.quit(undefined, undefined, api({ size: [320, 240] }))

  expect(canvas.operations).toHaveLength(1)
  expect(canvas.operations[0]).toMatch(/^fillRect\(lightgrey\)$/)
})

test("it should paint the quit with the game's own background", () => {
  const canvas = createCanvas()
  const behaviour = rendering(canvas)

  behaviour.quit(
    undefined,
    undefined,
    api({ size: [320, 240], backgroundColor: "rgb(1, 2, 3)" }),
  )

  expect(canvas.operations[0]).toBe("fillRect(rgb(1, 2, 3))")
})

test("it should listen to the canvas again when created after a destroy", () => {
  const canvas = createCanvas()
  const behaviour = rendering(canvas)
  behaviour.create({}, undefined, api({ size: [320, 240] }))
  const names = [...canvas.listeners.keys()]
  expect(names).toContain("mousedown")
  expect(names).toContain("touchstart")

  behaviour.destroy()
  expect(canvas.listeners.size).toBe(0)

  behaviour.create({}, undefined, api({ size: [320, 240] }))
  expect([...canvas.listeners.keys()]).toEqual(names)
})
