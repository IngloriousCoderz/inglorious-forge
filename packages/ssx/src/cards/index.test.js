import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { cards, resolveCardsFile } from "./index.js"

const mockScreenshot = vi.hoisted(() => vi.fn())

vi.mock("./chrome.js", () => ({
  findChrome: () => "/chrome",
  screenshot: mockScreenshot,
}))

describe("cards", () => {
  let rootDir

  beforeEach(async () => {
    vi.spyOn(console, "log").mockImplementation(() => {})
    rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssx-cards-test-"))
    await fs.mkdir(path.join(rootDir, "src"))
  })

  afterEach(async () => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
    await fs.rm(rootDir, { recursive: true, force: true })
  })

  const writeCards = (source, file = "social-cards.js") =>
    fs.writeFile(path.join(rootDir, "src", file), source)

  it("should picture each card into public/", async () => {
    await writeCards(`
      import css from "./card.css?inline"
      export default ["en", "it"].map((lang) => ({
        file: \`og-\${lang}.png\`, lang, css, body: \`<h1>\${lang}</h1>\`,
      }))
    `)
    await fs.writeFile(path.join(rootDir, "src", "card.css"), "h1{color:red}")
    const pages = []
    mockScreenshot.mockImplementation(async (chrome, page) => {
      pages.push(await fs.readFile(page, "utf8"))
    })

    const written = await cards({ rootDir })

    expect(written).toEqual([
      path.join(rootDir, "public", "og-en.png"),
      path.join(rootDir, "public", "og-it.png"),
    ])
    expect(mockScreenshot).toHaveBeenCalledWith(
      "/chrome",
      expect.stringMatching(/og-en\.html$/),
      path.join(rootDir, "public", "og-en.png"),
      expect.objectContaining({ lang: "en" }),
    )
    expect(pages[0]).toContain("h1{color:red}")
    expect(pages[1]).toContain('<html lang="it">')
  })

  it("should take the cards from a function, into the folder given", async () => {
    await writeCards(`
      export default async () => [{ file: "card.png", body: "<p>Hi</p>" }]
    `)
    const outDir = path.join(rootDir, "images")

    const written = await cards({ rootDir, outDir })

    expect(written).toEqual([path.join(outDir, "card.png")])
  })
})

describe("resolveCardsFile", () => {
  let rootDir

  beforeEach(async () => {
    rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssx-cards-test-"))
    await fs.mkdir(path.join(rootDir, "src"))
  })

  afterEach(async () => {
    await fs.rm(rootDir, { recursive: true, force: true })
  })

  it("should find a TypeScript module", async () => {
    await fs.writeFile(path.join(rootDir, "src", "social-cards.ts"), "")

    expect(resolveCardsFile(rootDir)).toBe(
      path.join(rootDir, "src", "social-cards.ts"),
    )
  })

  it("should use the module given", async () => {
    await fs.mkdir(path.join(rootDir, "src", "og"))
    await fs.writeFile(path.join(rootDir, "src", "og", "cards.js"), "")

    expect(resolveCardsFile(rootDir, "og/cards.js")).toBe(
      path.join(rootDir, "src", "og", "cards.js"),
    )
  })

  it("should throw when there are no cards", () => {
    expect(() => resolveCardsFile(rootDir)).toThrow(/No social cards found/)
  })
})
