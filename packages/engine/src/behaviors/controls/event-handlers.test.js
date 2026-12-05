import { v } from "@inglorious/utils/v.js"
import { describe, expect, test } from "vitest"

import { createGame } from "../../test.js"
import { createGamepadEntity, gamepad } from "../input/gamepad.js"
import { createInputEntity, input } from "../input/input.js"
import { isOwnInput } from "./event-handlers.js"
import { modernControls } from "./kinematic/modern.js"

describe("movement from a stick", () => {
  const X = 0

  function play() {
    return createGame({
      types: { Gamepad: gamepad(), Input: input(), Player: [modernControls()] },
      entities: {
        gamepad: createGamepadEntity({
          Axis0: "moveLeftRight",
          Btn0: "moveRight",
        }),
        input: createInputEntity(),
        game: { type: "Game", size: v(800, 600) },
        player: { type: "Player", position: v(400, 0, 300), maxSpeed: 100 },
      },
    })
  }

  test("a stick pushed left moves the player left", () => {
    const game = play()

    game.notify("gamepadAxis", { axis: "Axis0", value: -1 }).step(10)

    expect(game.entity("player").position[X]).toBeLessThan(400)
  })

  test("a stick let go stops the player", () => {
    const game = play()

    game.notify("gamepadAxis", { axis: "Axis0", value: 1 }).step(10)
    game.notify("gamepadAxis", { axis: "Axis0", value: 0 }).step()
    const [x] = game.entity("player").position
    game.step(10)

    expect(game.entity("player").position[X]).toBe(x)
  })

  test("a button still moves the player at full speed", () => {
    const game = play()

    game.notify("gamepadPress", { button: "Btn0" }).step(10)

    expect(game.entity("player").position[X]).toBeGreaterThan(400)
  })
})

describe("input from players", () => {
  const Z = 2

  function play() {
    return createGame({
      types: { Player: [modernControls()] },
      entities: {
        game: { type: "Game", size: v(800, 600) },
        ada: { type: "Player", playerId: "ada", position: v(400, 0, 300) },
        bob: { type: "Player", playerId: "bob", position: v(400, 0, 300) },
        solo: { type: "Player", position: v(400, 0, 300) },
      },
    })
  }

  test("a player's move moves their entity and unowned ones, not the other player's", () => {
    const game = play()

    game.notify("moveUp", { playerId: "ada" }).step(10)

    expect(game.entity("ada").position[Z]).toBeGreaterThan(300)
    expect(game.entity("solo").position[Z]).toBeGreaterThan(300)
    expect(game.entity("bob").position[Z]).toBe(300)
  })

  test("only the player who moved can stop", () => {
    const game = play()

    game.notify("moveUp", { playerId: "ada" }).step()
    game.notify("moveUpEnd", { playerId: "bob" }).step()

    expect(game.entity("ada").movement.moveUp).toBe(true)
  })

  test("input with no sender is everyone's", () => {
    expect(isOwnInput({ playerId: "ada" }, undefined)).toBe(true)
    expect(isOwnInput({ playerId: "ada" }, { value: 1 })).toBe(true)
    expect(isOwnInput({}, { playerId: "bob" })).toBe(true)
    expect(isOwnInput({ playerId: "ada" }, { playerId: "bob" })).toBe(false)
  })
})
