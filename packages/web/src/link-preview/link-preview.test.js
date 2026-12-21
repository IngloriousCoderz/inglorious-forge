import { describe, expect, it } from "vitest"

import { isPreviewAgent, previewPage } from "./index.js"

const PREVIEW = {
  title: "Wedding in Florence",
  description: "Saturday 12 June\n\nVilla Medici, Florence",
  url: "https://example.com/jobs/1",
  image: "https://example.com/cover.jpg",
  siteName: "Example",
  locale: "it",
}

describe("isPreviewAgent", () => {
  it("tells preview fetchers from browsers", () => {
    expect(isPreviewAgent("WhatsApp/2.23.20.0 A")).toBe(true)
    expect(isPreviewAgent("facebookexternalhit/1.1")).toBe(true)
    expect(isPreviewAgent("TelegramBot (like TwitterBot)")).toBe(true)
    expect(
      isPreviewAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false)
    expect(isPreviewAgent(null)).toBe(false)
  })
})

describe("previewPage", () => {
  it("writes the meta tags a preview reads, and asks not to be indexed", () => {
    const page = previewPage(PREVIEW)

    expect(page).toContain('<html lang="it">')
    expect(page).toContain("<title>Wedding in Florence — Example</title>")
    expect(page).toContain('<meta name="robots" content="noindex" />')
    expect(page).toContain(
      '<meta property="og:description" content="Saturday 12 June Villa Medici, Florence" />',
    )
    expect(page).toContain(
      '<meta property="og:image" content="https://example.com/cover.jpg" />',
    )
    expect(page).toContain(
      '<meta name="twitter:card" content="summary_large_image" />',
    )
  })

  it("leaves out what it isn't given", () => {
    const page = previewPage({ title: "Hi", url: PREVIEW.url })

    expect(page).not.toContain("og:image")
    expect(page).not.toContain("og:site_name")
    expect(page).toContain('<meta name="twitter:card" content="summary" />')
  })

  it("escapes what users wrote and cuts a long description", () => {
    const page = previewPage({
      ...PREVIEW,
      title: '"><script>alert(1)</script>',
      description: "a".repeat(500),
    })

    expect(page).not.toContain("<script>")
    expect(page).toContain("&quot;&gt;&lt;script&gt;")
    expect(page).toMatch(/content="a{199}…"/)
  })
})
