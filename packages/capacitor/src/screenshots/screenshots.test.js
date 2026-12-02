import { describe, expect, it } from "vitest"

import { isIgnored, pickScenarios, worldToPage } from "./index.js"

describe("pickScenarios", () => {
  const scenarios = { title: () => {}, drag: () => {}, menu: () => {} }

  it("plays them all when none is named", () => {
    expect(pickScenarios(scenarios)).toEqual(["title", "drag", "menu"])
  })

  it("plays the named ones in the order asked for", () => {
    expect(pickScenarios(scenarios, ["menu", "title"])).toEqual([
      "menu",
      "title",
    ])
  })

  it("names the unknown ones and lists the known", () => {
    expect(() => pickScenarios(scenarios, ["menu", "nope"])).toThrow(
      "Unknown scenarios: nope. Available: title, drag, menu.",
    )
  })
})

describe("worldToPage", () => {
  it("fits the world in the canvas, z growing upwards", () => {
    const at = worldToPage(
      { x: 50, y: 10, width: 400, height: 400 },
      { width: 800, depth: 600 },
    )

    expect(at(0, 600)).toEqual([50, 10])
    expect(at(800, 0)).toEqual([450, 310])
  })
})

describe("isIgnored", () => {
  it("lets through what matches a text or a pattern", () => {
    const ignore = ["Outdated Optimize Dep", /^favicon/]

    expect(isIgnored("504 (Outdated Optimize Dep)", ignore)).toBe(true)
    expect(isIgnored("favicon.ico not found", ignore)).toBe(true)
    expect(isIgnored("TypeError: x is undefined", ignore)).toBe(false)
  })
})
