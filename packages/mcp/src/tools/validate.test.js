import { describe, expect, it } from "vitest"

import { loadCorpus } from "../corpus/load.js"
import { validateImportsText } from "./validate.js"

const SOURCE_FILE = /\.(m?[jt]sx?|ijs|its|vue)$/

describe("validateImportsText", () => {
  it("accepts every @inglorious import of every example", () => {
    const failures = []
    let checked = 0
    for (const example of loadCorpus().examples) {
      for (const file of example.files) {
        if (
          !SOURCE_FILE.test(file.path) ||
          !file.content.includes("@inglorious/")
        )
          continue
        const label = `${example.name}/${file.path}`
        const lines = validateImportsText(file.content, label).split("\n")
        checked++
        failures.push(
          ...lines
            .filter((line) => line.startsWith("❌"))
            .map((line) => `${label}: ${line}`),
        )
      }
    }
    expect(checked).toBeGreaterThan(0)
    expect(failures).toEqual([])
  })

  it("rejects useStore from the web root", () => {
    expect(
      validateImportsText(`import { useStore } from "@inglorious/web"`),
    ).toMatch(/❌ useStore/)
  })

  it("rejects createGame from the engine root, which has none", () => {
    expect(
      validateImportsText(`import { createGame } from "@inglorious/engine"`),
    ).toMatch(/❌ @inglorious\/engine.*no root entry/)
  })

  it("accepts getFieldValue from web/form", () => {
    expect(
      validateImportsText(
        `import { getFieldValue } from "@inglorious/web/form"`,
      ),
    ).toMatch(/✅ getFieldValue/)
  })

  it("accepts setRoutes from web/router", () => {
    expect(
      validateImportsText(`import { setRoutes } from "@inglorious/web/router"`),
    ).toMatch(/✅ setRoutes/)
  })

  it("rejects the CLI packages, which cannot be imported", () => {
    const text = validateImportsText(
      `import { x } from "@inglorious/create-app"\nimport "@inglorious/create-game"`,
    )
    expect(text).toMatch(
      /❌ @inglorious\/create-app.*pnpm create @inglorious\/app/,
    )
    expect(text).toMatch(
      /❌ @inglorious\/create-game.*pnpm create @inglorious\/game/,
    )
  })

  it("reports unknown subpaths and checks require calls", () => {
    const text = validateImportsText(
      [
        `import { Router } from "@inglorious/web/nope"`,
        `const { createSelector } = require("@inglorious/store")`,
      ].join("\n"),
    )
    expect(text).toMatch(/unknown subpath/)
    expect(text).toMatch(/createSelector from @inglorious\/store/)
  })

  it("says so when there is nothing to check", () => {
    expect(validateImportsText("const a = 1")).toMatch(/No @inglorious imports/)
  })
})
