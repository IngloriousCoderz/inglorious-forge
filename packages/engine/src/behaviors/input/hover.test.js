import { beforeEach, describe, expect, test } from "vitest"

import { createGame } from "../../test.js"
import { hover } from "./hover.js"
import { createMouseEntity, mouse } from "./mouse.js"

const ON_THE_BUTTON = [400, 0, 300]
const OFF_THE_BUTTON = [700, 0, 100]

describe("a hovering pointer", () => {
  let game

  beforeEach(() => {
    game = createGame({
      types: {
        Mouse: [mouse(), hover()],
        Button: { entityPress() {} },
        Veil: {},
      },
      entities: {
        game: { type: "Game", size: [800, 600] },
        mouse: createMouseEntity({ cursor: "arrow" }),
        button: {
          type: "Button",
          position: ON_THE_BUTTON,
          size: [100, 0, 50],
          solid: true,
        },
        veil: {
          type: "Veil",
          position: OFF_THE_BUTTON,
          size: [100, 0, 50],
          solid: true,
        },
      },
    })
  })

  test("it stays an arrow over something that only blocks", () => {
    game.notify("mouseMove", OFF_THE_BUTTON).step()

    expect(game.entity("mouse").cursor).toBe("arrow")
  })

  test("it is an arrow when it is over nothing", () => {
    game.notify("mouseMove", [100, 0, 500]).step()

    expect(game.entity("mouse").cursor).toBe("arrow")
  })

  test("it is a hand when it is over something pressable", () => {
    game.notify("mouseMove", ON_THE_BUTTON).step()

    expect(game.entity("mouse").cursor).toBe("hand")
  })

  test("it stays a hand while it is holding something", () => {
    game.notify("mouseDown", ON_THE_BUTTON).step()
    expect(game.entity("mouse").cursor).toBe("hand")

    game.notify("mouseMove", OFF_THE_BUTTON).step()

    expect(game.entity("mouse").cursor).toBe("hand")
  })

  test("letting go puts the arrow back", () => {
    game.notify("mouseDown", ON_THE_BUTTON).step()
    game.notify("mouseUp", OFF_THE_BUTTON).step()
    game.notify("mouseMove", OFF_THE_BUTTON).step()

    expect(game.entity("mouse").cursor).toBe("arrow")
  })

  test("it still moves the pointer about", () => {
    game.notify("mouseMove", ON_THE_BUTTON).step()

    expect(game.entity("mouse").position).toEqual(ON_THE_BUTTON)
  })

  test("a mouse with no cursor of its own gets the resting one", () => {
    game = createGame({
      types: {
        Mouse: [mouse(), hover()],
        Button: { entityPress() {} },
        Veil: {},
      },
      entities: {
        game: { type: "Game", size: [800, 600] },
        mouse: createMouseEntity(),
      },
    })
    game.step()

    expect(game.entity("mouse").cursor).toBe("arrow")
  })

  test("it points how it was asked to away from anything pressable", () => {
    game = createGame({
      types: { Mouse: [mouse(), hover({ off: "crosshair" })], Button: {} },
      entities: {
        game: { type: "Game", size: [800, 600] },
        mouse: createMouseEntity({ cursor: "crosshair" }),
      },
    })

    game.notify("mouseMove", OFF_THE_BUTTON).step()

    expect(game.entity("mouse").cursor).toBe("crosshair")
  })

  test("it tells what it goes over and off", () => {
    const told = []
    const listen = (name) => (entity, id) => told.push([name, id])
    const game = createGame({
      types: {
        Mouse: [mouse(), hover()],
        Button: { entityPress() {} },
        Listener: {
          entityHoverStart: listen("start"),
          entityHoverEnd: listen("end"),
        },
      },
      entities: {
        game: { type: "Game", size: [800, 600] },
        mouse: createMouseEntity({ cursor: "arrow" }),
        button: {
          type: "Button",
          position: ON_THE_BUTTON,
          size: [100, 0, 50],
          solid: true,
        },
        listener: { type: "Listener" },
      },
    })

    game.notify("mouseMove", ON_THE_BUTTON).step()
    game.notify("mouseMove", ON_THE_BUTTON).step()
    game.notify("mouseMove", OFF_THE_BUTTON).step()

    expect(told).toEqual([
      ["start", "button"],
      ["end", "button"],
    ])
  })
})
