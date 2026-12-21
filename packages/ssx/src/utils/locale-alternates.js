import { escapeHTML } from "@inglorious/utils/data-structures/string.js"

import { getLocalizedPaths } from "./i18n.js"
import { formatPagePath } from "./paths.js"

/**
 * The `<link rel="alternate" hreflang>` elements that tell search engines a page's
 * versions in the other locales, for its `<head>`: one per locale, and `x-default` for
 * the default locale's. Empty for a page without a locale, or with `i18n.alternates`
 * set to `false`.
 *
 * Search engines want full URLs: they come from `sitemap.hostname`, as the sitemap's do.
 * Without one, the links have paths only. With `trailingSlash`, the paths end in a slash.
 *
 * @param {{ path: string, locale?: string }} page - The page, as the router lists it.
 * @param {{ i18n?: { defaultLocale?: string, locales?: string[], alternates?: boolean }, sitemap?: { hostname?: string }, trailingSlash?: boolean }} [options] - The site's options.
 * @returns {string} The link elements, or an empty string.
 */
export function getLocaleAlternateLinks(page, options = {}) {
  const { i18n = {}, sitemap = {} } = options
  if (i18n.alternates === false) return ""

  const paths = getLocalizedPaths(page, i18n)
  if (!Object.keys(paths).length) return ""

  const origin = (sitemap.hostname ?? "").replace(/\/+$/, "")
  const link = (hreflang, path) =>
    `<link rel="alternate" hreflang="${escapeHTML(hreflang)}" href="${escapeHTML(origin + formatPagePath(path, options))}">`

  const links = Object.entries(paths).map(([locale, path]) =>
    link(locale, path),
  )
  if (paths[i18n.defaultLocale]) {
    links.push(link("x-default", paths[i18n.defaultLocale]))
  }

  return links.join("\n")
}
