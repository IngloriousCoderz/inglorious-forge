import { expect, test } from "vitest"

import { images } from "./images.js"

test("it should keep an image the game made, under its id", async () => {
  const registry = images()
  const canvas = { width: 8, height: 8 }

  expect(registry.set("bit", canvas)).toBe(canvas)
  expect(registry.get("bit")).toBe(canvas)
  expect(canvas.id).toBe("bit")
  // Already there: `load` hands it back instead of fetching the id as a url.
  await expect(registry.load("bit", "/bit.png")).resolves.toBe(canvas)
})

test("it should forget made images on stop, as it does loaded ones", () => {
  const registry = images()
  registry.set("bit", {})

  registry.stop()

  expect(registry.get("bit")).toBeUndefined()
})
