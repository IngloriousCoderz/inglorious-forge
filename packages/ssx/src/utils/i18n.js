export function getLocaleFromPath(
  pathname,
  { defaultLocale = "en", locales = [] } = {},
) {
  const [pathOnly] = pathname.split("?")
  const [cleanPath] = pathOnly.split("#")
  const first = cleanPath.split("/").filter(Boolean)[0]

  if (first && locales.includes(first)) return first
  return defaultLocale
}

/**
 * The path of a page in a locale: the default locale's path as it is, the others with
 * the locale as their first segment (`/about` is `/it/about`, `/` is `/it`).
 *
 * @param {string} path - The page's path in the default locale.
 * @param {string} locale - The locale to localize it to.
 * @param {{ defaultLocale?: string }} config - The site's i18n configuration.
 * @returns {string} The localized path.
 */
export function localizePath(path, locale, { defaultLocale } = {}) {
  if (locale === defaultLocale) return path
  if (path === "/") return `/${locale}`
  return `/${locale}${path}`
}

/**
 * The paths of a page in every locale, from its path in one of them.
 *
 * @param {{ path: string, locale?: string }} page - A page, as the router lists it.
 * @param {{ defaultLocale?: string, locales?: string[] }} config - The site's i18n configuration.
 * @returns {Record<string, string>} The page's path by locale; empty for a page without a locale.
 */
export function getLocalizedPaths({ path, locale }, config = {}) {
  const { defaultLocale, locales = [] } = config
  if (!locale || !locales.includes(locale)) return {}

  const prefix = `/${locale}`
  let basePath = path
  if (locale !== defaultLocale) {
    if (path === prefix) basePath = "/"
    else if (path.startsWith(`${prefix}/`)) basePath = path.slice(prefix.length)
  }

  return Object.fromEntries(
    locales.map((code) => [code, localizePath(basePath, code, config)]),
  )
}

const RTL_SCRIPTS = new Set([
  "Adlm",
  "Arab",
  "Hebr",
  "Mand",
  "Nkoo",
  "Rohg",
  "Samr",
  "Syrc",
  "Thaa",
  "Yezi",
])

/**
 * The direction a language is written in, for the `dir` of `<html>`. The script comes
 * from the locale itself (`az-Arab`) or, when it names none, the likeliest one (`ar` is
 * written in Arabic script).
 *
 * @param {string} [locale] - A BCP 47 language tag, such as `ar` or `en-US`.
 * @returns {"ltr" | "rtl"} The text direction.
 */
export function getTextDirection(locale) {
  if (!locale) return "ltr"

  try {
    const { script } = new Intl.Locale(locale).maximize()
    return RTL_SCRIPTS.has(script) ? "rtl" : "ltr"
  } catch {
    return "ltr"
  }
}

const TRANSLATOR_ID = "i18n"

/**
 * Switches the app's @inglorious/i18n entity, if it has one, to `locale`. Immediate when
 * the locale's catalogue is loaded, as `waitForLocale` makes sure of: call it right before
 * rendering, so that every translation in the render is in that locale even when renders
 * for other locales share the same i18next instance.
 *
 * @param {Object} store - The application store.
 * @param {string} [locale] - The locale of the page.
 */
export function selectLocale(store, locale) {
  if (!locale || !hasTranslator(store)) return
  store.notify(`#${TRANSLATOR_ID}:localeChange`, locale)
}

/**
 * Switches the app's @inglorious/i18n entity, if it has one, to `locale`, and resolves
 * once its catalogue has loaded, or failed to. Without such an entity it resolves at once.
 *
 * @param {Object} store - The application store.
 * @param {string} [locale] - The locale of the page.
 * @returns {Promise<void>}
 */
export function waitForLocale(store, locale) {
  if (!locale || !hasTranslator(store)) return Promise.resolve()

  store.notify(`#${TRANSLATOR_ID}:localeChange`, locale)

  return new Promise((resolve) => {
    let unsubscribe = null
    const isLoaded = () => !store._api.getEntity(TRANSLATOR_ID).loadingLocale
    if (isLoaded()) return resolve()

    unsubscribe = store.subscribe(() => {
      if (!isLoaded()) return
      unsubscribe()
      resolve()
    })
  })
}

function hasTranslator(store) {
  const translator = store._api.getEntity(TRANSLATOR_ID)
  return Boolean(
    translator && store._api.getType(translator.type)?.localeChange,
  )
}
