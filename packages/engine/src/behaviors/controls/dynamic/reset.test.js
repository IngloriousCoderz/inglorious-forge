import { createStore } from "@inglorious/store/store.js"
import { expect, test } from "vitest"

import { modernControls } from "./modern.js"
import { shooterControls } from "./shooter.js"
import { tankControls } from "./tank.js"

test.each([
  ["modernControls", modernControls, "moveRight"],
  ["shooterControls", shooterControls, "moveUp"],
  ["tankControls", tankControls, "moveForward"],
])("%s should still move the entity after a reset", (_, controls, action) => {
  const store = createStore({
    types: { Player: [controls()], Mouse: {} },
    entities: {
      mouse: { type: "Mouse", position: [100, 0, 0] },
      player: {
        type: "Player",
        playerId: "a",
        position: [0, 0, 0],
        orientation: 0,
        maxSpeed: 250,
      },
    },
  })
  store.notify("update", 0.1)

  store.reset()
  store.notify(action, { playerId: "a" })
  store.notify("update", 0.1)

  expect(store.getEntity("player").position[0]).toBeGreaterThan(0)
})
