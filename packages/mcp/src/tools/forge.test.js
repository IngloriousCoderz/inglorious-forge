import { describe, expect, it } from "vitest"

import { getExampleText, listExamplesText } from "./examples.js"
import {
  listDocsText,
  listPackagesText,
  listSkillsText,
  readDocText,
  readFileText,
  readPackageText,
  readSkillText,
  scaffoldText,
} from "./forge.js"

describe("the offline reading tools", () => {
  it("reads the forge skill", () => {
    expect(readSkillText("forge")).toMatch(
      /^repo: docs\/forge\/\.well-known\/agent-skills\/forge\/SKILL\.md/,
    )
    expect(listSkillsText()).toMatch(/\d+ skills/)
  })

  it("reads a doc by site path and by URL", () => {
    expect(readDocText("web/guide/getting-started")).toMatch(
      /^repo: docs\/web\/docs\/guide\/getting-started\.md/,
    )
    expect(
      readDocText("https://inglorious.dev/store/api/reference.html"),
    ).toMatch(/^repo: docs\/store\/docs\/api\/reference\.md/)
    expect(readDocText("web")).toMatch(/^repo: docs\/web\/docs\/index\.md/)
    expect(readDocText("utils")).toMatch(/^repo: packages\/utils\/README\.md/)
  })

  it("lists docs, packages and examples", () => {
    expect(listDocsText("store")).toMatch(
      /docs\/store\/docs\/api\/reference\.md/,
    )
    expect(listDocsText("examples")).toMatch(/examples\/apps\/web-router/)
    expect(listPackagesText()).toMatch(/@inglorious\/store/)
    expect(readPackageText("store")).toMatch(/@inglorious\/store/)
    expect(listExamplesText("engine")).toMatch(/pong/)
  })

  it("gets an example with its sources, and suggests names for a typo", () => {
    expect(getExampleText("pong")).toMatch(/# Example: pong/)
    expect(() => getExampleText("pogn")).toThrow(/Closest: .*pong/)
  })

  it("returns a starter and a corpus file", async () => {
    expect(scaffoldText("game")).toMatch(/starter: game/)
    expect(await readFileText("examples/apps/web-router/package.json")).toMatch(
      /@inglorious/,
    )
  })

  it("rejects a path that escapes the repo", async () => {
    await expect(readFileText("../secrets")).rejects.toThrow(/Rejected path/)
  })
})
