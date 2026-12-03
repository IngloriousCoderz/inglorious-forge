import { beforeEach, describe, expect, test } from "vitest"

import { createGame } from "../../test.js"
import { button, pressable } from "./button.js"

describe("a button", () => {
  let game

  beforeEach(() => {
    game = createGame({
      types: { Button: [button()] },
      entities: {
        game: { type: "Game", size: [800, 600] },
        one: { type: "Button", position: [400, 0, 300], size: [100, 0, 50] },
        two: { type: "Button", position: [500, 0, 300], size: [100, 0, 50] },
      },
    })
  })

  test("looks pressed while it is pressed", () => {
    game.notify("entityPress", "one")
    game.step()

    expect(game.entity("one").state).toBe("pressed")
  })

  test("stops looking pressed when let go", () => {
    game.notify("entityPress", "one")
    game.step()

    game.notify("entityRelease", "one")
    game.step()

    expect(game.entity("one").state).toBe("default")
  })

  test("pressing one button does not press them all", () => {
    game.notify("entityPress", "one")
    game.step()

    expect(game.entity("one").state).toBe("pressed")
    expect(game.entity("two").state).toBe("default")
  })

  test("letting go of one button does not let go of them all", () => {
    game.notify("entityPress", "one")
    game.notify("entityPress", "two")
    game.step()

    game.notify("entityRelease", "one")
    game.step()

    expect(game.entity("one").state).toBe("default")
    expect(game.entity("two").state).toBe("pressed")
  })

  test("a click on its own leaves it alone", () => {
    game.notify("entityClick", "one")
    game.step()

    expect(game.entity("one").state).toBe("default")
  })

  test("it starts off not pressed", () => {
    game.step()

    expect(game.entity("one").state).toBe("default")
  })

  test("a finger presses it and lets it go", () => {
    game.notify("entityTouchStart", "one")
    game.step()
    expect(game.entity("one").state).toBe("pressed")
    expect(game.entity("two").state).toBe("default")

    game.notify("entityTouchEnd", { targetId: "one", position: [400, 0, 300] })
    game.step()
    expect(game.entity("one").state).toBe("default")
  })

  test("knows when the pointer is over it", () => {
    game.notify("entityHoverStart", "one")
    game.step()
    expect(game.entity("one").hovered).toBe(true)
    expect(game.entity("two").hovered).toBeFalsy()

    game.notify("entityPress", "one")
    game.notify("entityHoverEnd", "one")
    game.step()
    expect(game.entity("one").hovered).toBe(false)
  })
})

describe("a pressable button", () => {
  test("notifies its event when pressed, and only then", () => {
    const game = createGame({
      types: {
        Button: [button(), pressable()],
        Counter: {
          create(entity) {
            entity.count = 0
          },
          bump(entity) {
            entity.count += 1
          },
        },
      },
      entities: {
        game: { type: "Game", size: [800, 600] },
        one: { type: "Button", event: "bump" },
        counter: { type: "Counter" },
      },
    })

    game.notify("entityPress", "one").step()
    game.notify("entityRelease", "one").step()

    expect(game.entity("counter").count).toBe(1)
  })
  test("carries its payload", () => {
    const game = createGame({
      types: {
        Button: [button(), pressable()],
        Counter: {
          create(entity) {
            entity.count = 0
          },
          bump(entity, by) {
            entity.count += by
          },
        },
      },
      entities: {
        game: { type: "Game", size: [800, 600] },
        three: { type: "Button", event: "bump", payload: 3 },
        counter: { type: "Counter" },
      },
    })

    game.notify("entityPress", "three").step()

    expect(game.entity("counter").count).toBe(3)
  })
})
