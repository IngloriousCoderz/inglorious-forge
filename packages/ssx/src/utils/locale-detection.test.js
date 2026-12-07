import { afterEach, describe, expect, it, vi } from "vitest"

import { getLocalizedPaths, localizePath } from "./i18n"
import {
  getLocaleDetectionScript,
  LOCALE_STORAGE_KEY,
  saveLocale,
} from "./locale-detection"

const CONFIG = {
  defaultLocale: "en",
  locales: ["en", "it", "pt-BR"],
  localeDetection: true,
}

describe("localizePath", () => {
  it("should keep the default locale unprefixed", () => {
    expect(localizePath("/about", "en", CONFIG)).toBe("/about")
  })

  it("should prefix the other locales", () => {
    expect(localizePath("/about", "it", CONFIG)).toBe("/it/about")
    expect(localizePath("/", "it", CONFIG)).toBe("/it")
  })
})

describe("getLocalizedPaths", () => {
  it("should list a page's path in every locale", () => {
    expect(
      getLocalizedPaths({ path: "/it/about", locale: "it" }, CONFIG),
    ).toEqual({ en: "/about", it: "/it/about", "pt-BR": "/pt-BR/about" })
  })

  it("should handle the home and trailing slashes", () => {
    expect(getLocalizedPaths({ path: "/it", locale: "it" }, CONFIG)).toEqual({
      en: "/",
      it: "/it",
      "pt-BR": "/pt-BR",
    })
    expect(
      getLocalizedPaths({ path: "/it/about/", locale: "it" }, CONFIG).en,
    ).toBe("/about/")
  })

  it("should be empty for a page without a locale", () => {
    expect(getLocalizedPaths({ path: "/404" }, CONFIG)).toEqual({})
  })
})

describe("saveLocale", () => {
  afterEach(() => localStorage.clear())

  it("should remember the choice", () => {
    saveLocale("it")
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("it")
  })
})

describe("getLocaleDetectionScript", () => {
  it("should be empty without localeDetection", () => {
    const { localeDetection, ...config } = CONFIG // eslint-disable-line no-unused-vars
    expect(
      getLocaleDetectionScript({ path: "/", locale: "en" }, { i18n: config }),
    ).toBe("")
    expect(getLocaleDetectionScript({ path: "/", locale: "en" })).toBe("")
  })

  it("should be empty for a page without a locale", () => {
    expect(getLocaleDetectionScript({ path: "/404" }, { i18n: CONFIG })).toBe(
      "",
    )
  })

  it("should not let the paths close the script", () => {
    const script = getLocaleDetectionScript(
      { path: "/</script>", locale: "en" },
      { i18n: CONFIG },
    )
    expect(script.match(/<\/script>/g)).toHaveLength(1)
  })

  describe("in the browser", () => {
    const run = (
      page,
      { saved = null, languages = ["en-US"], url, trailingSlash } = {},
    ) => {
      const script = getLocaleDetectionScript(page, {
        i18n: CONFIG,
        trailingSlash,
      })
      const code = script.replace(/^<script>/, "").replace(/<\/script>$/, "")
      const { pathname, search, hash } = new URL(url ?? page.path, "https://x")
      const location = { pathname, search, hash, replace: vi.fn() }
      const storage = {
        getItem: (key) => (key === LOCALE_STORAGE_KEY ? saved : null),
      }
      const navigator = { languages, language: languages[0] }

      new Function("localStorage", "navigator", "location", code)(
        storage,
        navigator,
        location,
      )

      return location.replace.mock.calls[0]?.[0] ?? null
    }

    it("should follow the browser on a default locale page", () => {
      expect(
        run({ path: "/about", locale: "en" }, { languages: ["it-IT"] }),
      ).toBe("/it/about")
      expect(run({ path: "/", locale: "en" }, { languages: ["pt-br"] })).toBe(
        "/pt-BR",
      )
    })

    it("should take the first browser language the site has", () => {
      expect(
        run({ path: "/", locale: "en" }, { languages: ["de", "en", "it"] }),
      ).toBeNull()
      expect(run({ path: "/", locale: "en" }, { languages: ["de"] })).toBeNull()
    })

    it("should leave the other locales to the link that led there", () => {
      expect(
        run({ path: "/it/about", locale: "it" }, { languages: ["en-US"] }),
      ).toBeNull()
    })

    it("should follow the saved choice on every page", () => {
      expect(
        run(
          { path: "/it/about", locale: "it" },
          { saved: "en", languages: ["it"] },
        ),
      ).toBe("/about")
      expect(
        run(
          { path: "/about", locale: "en" },
          { saved: "en", languages: ["it"] },
        ),
      ).toBeNull()
    })

    it("should ignore a saved locale the site does not have", () => {
      expect(
        run(
          { path: "/about", locale: "en" },
          { saved: "fr", languages: ["it"] },
        ),
      ).toBe("/it/about")
    })

    it("should end the paths in a slash with trailingSlash", () => {
      expect(
        run(
          { path: "/", locale: "en" },
          { languages: ["it"], trailingSlash: true },
        ),
      ).toBe("/it/")
    })

    it("should keep the query, the hash and the trailing slash", () => {
      expect(
        run(
          { path: "/about", locale: "en" },
          { languages: ["it"], url: "/about/?from=mail#team" },
        ),
      ).toBe("/it/about/?from=mail#team")
    })
  })
})
