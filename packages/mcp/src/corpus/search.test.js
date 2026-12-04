import { describe, expect, it } from "vitest"

import { loadCorpus } from "./load.js"
import { searchCorpus } from "./search.js"

const TOP_THREE = 3
const MANY_HITS = 4

describe("searchCorpus", () => {
  it("puts the store API reference in the top 3 for createStore", () => {
    const paths = pathsOf(searchCorpus("createStore", "all", MANY_HITS)).slice(
      0,
      TOP_THREE,
    )
    expect(paths).toContain("docs/store/docs/api/reference.md")
  })

  it("puts the web router page first for router", () => {
    const [first] = pathsOf(searchCorpus("router", "all", MANY_HITS))
    expect(first).toBe("docs/web/docs/featured/router.md")
  })

  it("narrows to a scope and a package", () => {
    const text = searchCorpus("store", "examples", MANY_HITS, "@inglorious/web")
    for (const line of text
      .split("\n")
      .filter((item) => /^\d+\. /.test(item))) {
      expect(line).toMatch(/^\d+\. \[example\] .*\(web\)/)
    }
  })

  it("says so when nothing matches", () => {
    expect(searchCorpus("zzqxjwv", "docs", MANY_HITS)).toMatch(/No hits/)
  })

  it("is built from the local checkout", () => {
    const corpus = loadCorpus()
    expect(corpus.docs.length).toBeGreaterThan(0)
    expect(corpus.skills.map((skill) => skill.name)).toContain("forge")
  })
})

function pathsOf(text) {
  return [...text.matchAll(/^\s+path: (.+)$/gm)].map((match) => match[1])
}
