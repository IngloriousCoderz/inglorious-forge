import { createGame } from "@inglorious/engine/test.js"
import { beforeEach, describe, test } from "vitest"

import gameConfig from "@/game.ijs"

/**
 * Every state the game passes through, in order.
 *
 * Nothing is flown here, so the bird falls, misses a pipe and the game ends: the states
 * are recorded as they pass rather than waited for one at a time.
 */
const states = (game, frames = 400) => {
  const seen = [game.entity("game").state]

  for (let i = 0; i < frames; i++) {
    game.step()

    const now = game.entity("game").state

    if (seen.at(-1) !== now) seen.push(now)
  }

  return seen
}

describe("Flapper", () => {
  let game

  beforeEach(() => {
    game = createGame(gameConfig)
  })

  test("waits on the title screen", () => {
    game.step(4)

    game.step()

    game.check(
      game.entity("game").state === "title",
      "the game waits on the title screen",
    )
    game.check(
      game.entity("title").value === "Inglorious Flapper",
      "which says what it is",
    )
    game.check(
      game.entity("countdown").value === "",
      "and nothing else is said yet",
    )
  })

  test("begins the countdown on a press", () => {
    game.step(4)

    game.press("Enter")

    game.check(
      game.entity("game").state === "countdown",
      "pressing begins the countdown",
    )
    game.check(game.entity("countdown").value !== "", "which is counted down")
  })

  test("counts down into the play", () => {
    game.step(4)
    game.press("Enter")

    const seen = states(game)

    game.check(seen[0] === "countdown", "the countdown runs")
    game.check(seen.includes("play"), "and it runs into the play")
  })

  test("ends an unplayed bird", () => {
    game.step(4)
    game.press("Enter")

    const seen = states(game)

    game.check(
      seen.includes("score"),
      "an unplayed bird reaches the end of the game",
    )
  })

  test("says what happened when it is over", () => {
    game.step(4)
    game.press("Enter")
    states(game)

    game.step()

    game.check(game.entity("game").state === "score", "the game is over")
    game.check(
      game.entity("gameOver").value === "Oof! You lost!",
      "which says so",
    )
    game.check(
      game.entity("gameOverScore").value !== "",
      "and shows what it came to",
    )
  })

  test("sends pipes the bird crashes into, and clears them for the next round", () => {
    game.step(4)
    game.press("Enter")
    while (game.entity("game").state !== "play") game.step()

    // Held high, out of the gap: only a pipe can bring it down.
    let frames = 0
    while (game.entity("game").state === "play" && frames++ < 2000) {
      game.entity("bird").position[1] = 280
      game.entity("bird").velocity[1] = 0
      game.step()
    }

    game.check(game.entity("game").state === "score", "a pipe ends the round")
    game.check(pipes(game).length > 0, "with the pipes still on the screen")

    game.step(200)
    game.press("Enter")
    game.step()

    game.check(pipes(game).length === 0, "which go when a new round begins")
  })
})

/** The pipes in play. */
function pipes(game) {
  return Object.values(game.state()).filter(({ type }) => type === "Pipe")
}
