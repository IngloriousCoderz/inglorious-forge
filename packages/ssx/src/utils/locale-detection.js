import { getLocalizedPaths } from "./i18n.js"
import { formatPagePath } from "./paths.js"

/** Where the visitor's choice of locale is kept, in `localStorage`. */
export const LOCALE_STORAGE_KEY = "ssx-locale"

/**
 * Remembers the locale the visitor chose. From then on, with `i18n.localeDetection`,
 * every page they open moves to that locale. Client navigation to a page in another
 * locale calls it already: call it for a switch that stays on the page.
 *
 * @param {string} locale - The chosen locale.
 */
export function saveLocale(locale) {
  try {
    globalThis.localStorage?.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Not remembering the choice is better than breaking the switch.
  }
}

/**
 * The inline script that moves a page to the visitor's locale before it shows, for the
 * page's `<head>`. Empty when the site has no `i18n.localeDetection` or the page has no
 * locale.
 *
 * The visitor's locale is the one they chose (see `saveLocale`), else the first of the
 * browser's languages the site has (`it-CH` picks `it`), else the default locale.
 * Without a choice, only pages in the default locale move: they are the ones the
 * visitor did not pick, while a link to `/it/...` was meant, and crawlers, which have no
 * saved choice and usually read English, still reach every locale.
 *
 * @param {{ path: string, locale?: string }} page - The page, as the router lists it.
 * @param {{ i18n?: { defaultLocale?: string, locales?: string[], localeDetection?: boolean }, trailingSlash?: boolean }} [options] - The site's options.
 * @returns {string} The `<script>` element, or an empty string.
 */
export function getLocaleDetectionScript(page, options = {}) {
  const { i18n: config = {} } = options
  if (!config.localeDetection) return ""

  const paths = Object.fromEntries(
    Object.entries(getLocalizedPaths(page, config)).map(([locale, path]) => [
      locale,
      formatPagePath(path, options),
    ]),
  )
  if (!Object.keys(paths).length) return ""

  const data = toScriptJSON({
    paths,
    locale: page.locale,
    defaultLocale: config.defaultLocale,
    storageKey: LOCALE_STORAGE_KEY,
  })

  return `<script>(${detectLocale.toString()})(${data})</script>`
}

/* global location */
/**
 * Runs in the browser, inlined in the page as its source: keep it self-contained and
 * plain, as old browsers read it too.
 * @param {{ paths: Record<string, string>, locale: string, defaultLocale: string, storageKey: string }} data
 */
function detectLocale(data) {
  try {
    var locales = Object.keys(data.paths)
    var target = null
    var saved = null
    try {
      saved = localStorage.getItem(data.storageKey)
    } catch {
      // Storage may be off: then there is no choice to follow.
    }

    if (saved && data.paths[saved]) {
      target = saved
    } else if (data.locale === data.defaultLocale) {
      var languages = navigator.languages || [navigator.language]
      for (var i = 0; i < languages.length && !target; i++) {
        target = match(String(languages[i] || ""))
      }
    }
    if (!target || target === data.locale) return

    var path = data.paths[target]
    // Without `trailingSlash`, keeps the one the host serves the pages with, sparing
    // a redirect. The home's says nothing: it always has one.
    var hasSlash = location.pathname !== "/" && /\/$/.test(location.pathname)
    if (hasSlash && !/\/$/.test(path)) path += "/"
    location.replace(path + location.search + location.hash)
  } catch {
    // Staying on the page is better than breaking it.
  }

  function match(language) {
    var lower = language.toLowerCase()
    var base = lower.split("-")[0]
    var exact = null
    var partial = null
    for (var j = 0; j < locales.length; j++) {
      var candidate = locales[j].toLowerCase()
      if (candidate === lower) exact = exact || locales[j]
      else if (candidate === base) partial = partial || locales[j]
    }
    return exact || partial
  }
}

// JSON in a `<script>` must not close it, whatever the paths contain.
function toScriptJSON(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c")
}
