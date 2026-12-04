import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { describe, expect, it } from "vitest"

import { apiEntry } from "./api-text.js"

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url))
const ENGINE = "packages/engine/src/core/engine.js"
const GAME = "packages/engine/src/behaviors/game.js"
const COMPASS = "packages/web/src/device/compass/index.js"
const COMPASS_HANDLERS = "packages/web/src/device/compass/handlers.js"

// A repo of just the given files, read from this checkout.
function repoOf(...paths) {
  return {
    pathSet: new Set(paths),
    read: (path) => readFileSync(`${ROOT}${path}`, "utf8"),
  }
}

describe("the signatures of a source file with no .d.ts", () => {
  it("lists the public methods of a class with their parameters", () => {
    const { js } = apiEntry(null, ENGINE, repoOf(ENGINE))
    expect(js).toMatch(/^export class Engine \{/m)
    expect(js).toMatch(/^ {2}constructor\(\.\.\.gameConfigs\)$/m)
    expect(js).toMatch(/^ {2}update\(dt\)$/m)
    expect(js).toMatch(/^ {2}async init\(\)$/m)
  })

  it("puts the JSDoc of a method on the line above it", () => {
    const { js } = apiEntry(null, ENGINE, repoOf(ENGINE))
    expect(js).toMatch(/\/\*\* Starts the game engine[^\n]*\*\/\n {2}start\(\)/)
  })

  it("skips #private and _internal members", () => {
    const { js } = apiEntry(null, ENGINE, repoOf(ENGINE))
    expect(js).not.toMatch(/#\w+\(|_\w+\(/)
  })

  it("lists the handlers a behavior factory returns", () => {
    const { js } = apiEntry(null, GAME, repoOf(GAME))
    expect(js).toMatch(/^export function game\(\): \{/m)
    expect(js).toMatch(/^ {2}pause\(entity\)$/m)
    expect(js).toMatch(/^ {2}keyboardKeyUp\(entity, code\)$/m)
  })

  it("follows the handlers module of a type one level deep", () => {
    const { js } = apiEntry(null, COMPASS, repoOf(COMPASS, COMPASS_HANDLERS))
    expect(js).toMatch(/^export const Compass = \{/m)
    expect(js).toMatch(/^ {2}create\(entity\)$/m)
    expect(js).toMatch(/^ {2}compassPermissionsRequest\(entity, _, api\)$/m)
  })

  it("falls back to the one-line signature when there is nothing to list", () => {
    const { js } = apiEntry(null, COMPASS, repoOf(COMPASS))
    expect(js).toMatch(/^export const Compass = \{ \.\.\.handlers \}$/m)
  })
})
