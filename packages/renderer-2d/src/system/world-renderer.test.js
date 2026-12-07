import { expect, test } from "vitest"

import { callsTo, createContext } from "../test/canvas.js"
import { worldRenderer } from "./world-renderer.js"

const A_VIEWPORT = [800, 600]
const NO_LAYER = 0

test("it should start with a canvas cleared in the colour of the game", () => {
  const { calls } = drawing({ game: aGame({ backgroundColor: "black" }) })

  const [, , , width, height] = callsTo(calls, "fillRect")[0]

  expect(callsTo(calls, "fillStyle")[0]).toEqual(["fillStyle", "black"])
  expect([width, height]).toEqual(A_VIEWPORT)
})

test("it should start with a canvas cleared in a light colour when the game has no say", () => {
  expect(callsTo(drawing({}).calls, "fillStyle")[0]).toEqual([
    "fillStyle",
    "lightgrey",
  ])
})

test("it should put the world back the way it found it", () => {
  const { calls } = drawing({ entities: { ball: anEntity("ball", [10, 20]) } })

  expect(calls[0][0]).toBe("fillStyle")
  expect(calls.at(-1)[0]).toBe("restore")
})

test("it should not draw something that is not in the world", () => {
  const { calls } = drawing({
    entities: { ball: anEntity("ball", [10, 20]), ghost: { type: "Ball" } },
  })

  expect(rendered(calls)).toEqual(["ball"])
})

test("it should draw the further things first", () => {
  const { calls } = drawing({
    entities: {
      behind: anEntity("behind", [0, 0, 100]),
      ahead: anEntity("ahead", [0, 0, 0]),
    },
  })

  expect(rendered(calls)).toEqual(["behind", "ahead"])
})

test("it should draw things on separate layers in the order they are numbered", () => {
  const { calls } = drawing({
    entities: {
      front: anEntity("front", [0, 0, 100], 1),
      back: anEntity("back", [0, 0, 0], 0),
    },
  })

  expect(rendered(calls)).toEqual(["back", "front"])
})

test("it should follow the camera when the game is not being developed", () => {
  const { calls } = drawing({
    entities: { camera: aCamera([100, 0, 200]) },
    game: aGame(),
  })

  expect(moved(calls).slice(0, 3)).toEqual([
    [A_VIEWPORT[0] / 2, A_VIEWPORT[1] / 2],
    [0, -A_VIEWPORT[1]],
    [-100, 200],
  ])
})

test("it should not follow the camera while the game is being developed", () => {
  const { calls } = drawing({
    entities: { camera: aCamera([100, 0, 200]) },
    game: aGame({ devMode: true }),
  })

  expect(moved(calls)).not.toContainEqual([0, -A_VIEWPORT[1]])
})

test("it should leave a camera that is switched off alone", () => {
  const { calls } = drawing({
    entities: { camera: aCamera([100, 0, 200], false) },
    game: aGame(),
  })

  expect(moved(calls)).not.toContainEqual([0, -A_VIEWPORT[1]])
})

test("it should bring the camera closer by how much it is zoomed in", () => {
  const { calls } = drawing({
    entities: { camera: aCamera([0, 0, 0], true, 2) },
    game: aGame(),
  })

  expect(callsTo(calls, "scale")[0]).toEqual(["scale", 2, 2])
})

test("it should leave a camera with no zoom as it is", () => {
  const { calls } = drawing({
    entities: { camera: aCamera([0, 0, 0]) },
    game: aGame(),
  })

  expect(callsTo(calls, "scale")[0]).toEqual(["scale", 1, 1])
})

test("it should put the world back even when something cannot be drawn", () => {
  const { calls, ctx } = createContext()
  const render = worldRenderer({ getContext: () => ctx })
  const all = { game: aGame(), ball: anEntity("ball", [10, 20]) }
  const failing = () => {
    throw new Error("cannot draw")
  }

  expect(() =>
    render(all, {
      getType: () => ({ render: failing }),
      getEntity: (id) => all[id],
    }),
  ).toThrow()
  expect(callsTo(calls, "save").length).toBe(callsTo(calls, "restore").length)
})

/**
 * Where the world was moved to, as opposed to where the things in it were put.
 *
 * The camera is the first thing drawn, so its moves come first; everything after belongs
 * to the entities, which each get a move of their own to stand them where they belong.
 */
function moved(calls) {
  return callsTo(calls, "translate").map(([, x, y]) => [x, y])
}

/** The names of the renderers that were used, in the order they were used. */
function rendered(calls) {
  return callsTo(calls, "fillText").map(([, name]) => name)
}

/** What drawing the world once asks a canvas to do. */
function drawing({ entities = {}, game = aGame() } = {}) {
  const { calls, ctx } = createContext()
  const render = worldRenderer({ getContext: () => ctx })

  const all = { game, ...entities }
  render(all, {
    getType: () => ({ render: aRenderer() }),
    getEntity: (id) => all[id],
  })

  return { calls }
}

function aGame(properties = {}) {
  return { type: "Game", size: A_VIEWPORT, ...properties }
}

function anEntity(name, position, layer = NO_LAYER) {
  return { type: name, position, layer }
}

function aCamera(position, isActive = true, zoom) {
  return { type: "Camera", position, isActive, zoom }
}

/** A renderer that writes its own name onto the canvas, so the order is easy to read. */
function aRenderer() {
  return (entity, ctx) => {
    ctx.save()
    ctx.fillText(entity.type, 0, 0)
    ctx.restore()
  }
}
