import { expect, test, vi } from "vitest"

import { game } from "./game.js"

test("pauseToggle pauses a running game and resumes a paused one", () => {
  const type = game()
  const api = { notify: vi.fn() }

  type.pauseToggle({ paused: false }, undefined, api)
  expect(api.notify).toHaveBeenLastCalledWith("pause")

  type.pauseToggle({ paused: true }, undefined, api)
  expect(api.notify).toHaveBeenLastCalledWith("resume")
})
