import { describe, expect, it } from "vitest"

import { getApiText } from "./api.js"

describe("getApiText", () => {
  it("lists the exports and the declarations of web/form", () => {
    expect(getApiText(["@inglorious/web/form"])).toContain("getFieldValue")
  })

  it("covers several specifiers in one call", () => {
    const text = getApiText(["@inglorious/web/form", "@inglorious/store"])
    expect(text).toMatch(/## @inglorious\/web\/form/)
    expect(text).toMatch(/## @inglorious\/store/)
  })

  it("shrinks when asked for names", () => {
    const all = getApiText(["@inglorious/web/form"])
    const focused = getApiText(["@inglorious/web/form"], ["Form"])
    expect(focused.length).toBeLessThan(all.length)
  })

  it("serves the .d.ts of a package that maps its types per file", () => {
    for (const spec of [
      "@inglorious/engine/core/engine",
      "@inglorious/engine/core/engine.js",
    ]) {
      expect(getApiText([spec])).toMatch(/getState\(\): EntitiesState/)
    }
  })

  it("names the valid subpaths of an unknown one", () => {
    expect(getApiText(["@inglorious/web/nope"])).toMatch(/Unknown subpath/)
  })
})
