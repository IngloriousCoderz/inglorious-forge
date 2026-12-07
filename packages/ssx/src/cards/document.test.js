import { html } from "@inglorious/web"
import { describe, expect, it } from "vitest"

import { toDocument } from "./document.js"

const ASSETS = "file:///site/public/"

describe("toDocument", () => {
  it("should wrap an HTML body in a document of the Open Graph size", async () => {
    const document = await toDocument({ body: "<h1>Hello</h1>" }, ASSETS)

    expect(document).toMatch(/^<!DOCTYPE html>/)
    expect(document).toContain('<html lang="en">')
    expect(document).toContain("width: 1200px; height: 630px;")
    expect(document).toContain("<body><h1>Hello</h1></body>")
  })

  it("should resolve relative URLs against the assets", async () => {
    const document = await toDocument({ body: "" }, ASSETS)

    expect(document).toContain('<base href="file:///site/public/">')
  })

  it("should render a lit template", async () => {
    const title = "Ciao"
    const document = await toDocument(
      { body: html`<h1 class="title">${title}</h1>` },
      ASSETS,
    )

    expect(document).toMatch(/<h1 class="title">(<!--.*?-->)*Ciao/)
  })

  it("should apply the card's language, size and styles", async () => {
    const document = await toDocument(
      {
        body: "",
        lang: "it",
        width: 800,
        height: 418,
        css: "h1 { color: red }",
      },
      ASSETS,
    )

    expect(document).toContain('<html lang="it">')
    expect(document).toContain("width: 800px; height: 418px;")
    expect(document).toContain("h1 { color: red }")
  })
})
