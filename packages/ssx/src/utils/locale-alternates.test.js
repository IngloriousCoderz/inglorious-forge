import { describe, expect, it } from "vitest"

import { getLocaleAlternateLinks } from "./locale-alternates"

const i18n = { defaultLocale: "en", locales: ["en", "it"] }
const sitemap = { hostname: "https://example.com/" }

describe("getLocaleAlternateLinks", () => {
  it("should link the page in every locale, with x-default", () => {
    expect(
      getLocaleAlternateLinks(
        { path: "/it/about", locale: "it" },
        { i18n, sitemap },
      ),
    ).toBe(
      [
        `<link rel="alternate" hreflang="en" href="https://example.com/about">`,
        `<link rel="alternate" hreflang="it" href="https://example.com/it/about">`,
        `<link rel="alternate" hreflang="x-default" href="https://example.com/about">`,
      ].join("\n"),
    )
  })

  it("should link paths only without a hostname", () => {
    expect(
      getLocaleAlternateLinks({ path: "/", locale: "en" }, { i18n }),
    ).toContain(`<link rel="alternate" hreflang="it" href="/it">`)
  })

  it("should end the paths in a slash with trailingSlash", () => {
    const links = getLocaleAlternateLinks(
      { path: "/it", locale: "it" },
      { i18n, sitemap, trailingSlash: true },
    )
    expect(links).toContain(`hreflang="en" href="https://example.com/"`)
    expect(links).toContain(`hreflang="it" href="https://example.com/it/"`)
  })

  it("should be empty for a page without a locale", () => {
    expect(getLocaleAlternateLinks({ path: "/404" }, { i18n, sitemap })).toBe(
      "",
    )
  })

  it("should be empty with alternates off", () => {
    expect(
      getLocaleAlternateLinks(
        { path: "/", locale: "en" },
        { i18n: { ...i18n, alternates: false }, sitemap },
      ),
    ).toBe("")
  })

  it("should escape the URLs", () => {
    expect(
      getLocaleAlternateLinks({ path: `/a"b`, locale: "en" }, { i18n }),
    ).toContain(`href="/a&quot;b"`)
  })
})
