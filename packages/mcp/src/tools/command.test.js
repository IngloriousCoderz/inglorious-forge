import { describe, expect, it } from "vitest"

import { createCommandText } from "./command.js"

describe("createCommandText", () => {
  it("answers every prompt of a game", () => {
    const text = createCommandText({
      kind: "game",
      name: "demo-game",
      template: "ijs",
    })
    const command = text
      .split("\n")
      .find((line) => line.startsWith("pnpm create"))
    expect(command).toMatch(/ --no-pwa --no-mobile --skills$/)
    expect(text).toMatch(/WARNING/)
  })

  it("answers every prompt of an app", () => {
    const text = createCommandText({
      kind: "app",
      name: "walka",
      template: "ts",
      mobile: true,
      syntax: "jsx",
      languages: ["en", "it"],
    })
    const command = text
      .split("\n")
      .find((line) => line.startsWith("pnpm create"))
    for (const flag of [
      /@inglorious\/app walka /,
      /--template=ts/,
      /--mobile/,
      /--app-id=com\.walka\.app/,
      /--i18n --languages=en,it/,
      /--no-push --no-pwa/,
      /--no-analytics/,
      /--skills$/,
    ]) {
      expect(command).toMatch(flag)
    }
  })

  it("rejects names that are not plain folder names", () => {
    expect(() => createCommandText({ kind: "app", name: "../x" })).toThrow(
      /plain folder name/,
    )
  })
})
