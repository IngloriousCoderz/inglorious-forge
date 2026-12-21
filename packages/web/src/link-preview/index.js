import { escapeHTML } from "@inglorious/utils/data-structures/string.js"

// Programs that fetch a link to show its preview, reading the meta tags and
// running no scripts. Search engines too: they get the same page, which asks
// not to be indexed.
const PREVIEW_AGENTS =
  /whatsapp|facebookexternalhit|facebot|meta-externalagent|twitterbot|telegrambot|slackbot|linkedinbot|discordbot|skypeuripreview|pinterest|redditbot|applebot|googlebot|bingbot|duckduckbot|yandex|embedly|iframely|vkshare|viber|line-poker/i

const DESCRIPTION_LENGTH = 200
const ELLIPSIS = "…"
const START = 0

/**
 * Whether a request comes from something that previews links, rather than a
 * person's browser.
 *
 * @param {string | null | undefined} userAgent The User-Agent header.
 * @returns {boolean}
 */
export function isPreviewAgent(userAgent) {
  return PREVIEW_AGENTS.test(userAgent ?? "")
}

/**
 * The page a link preview reads: Open Graph and Twitter meta tags, with
 * `noindex`, and the same text in its body for a preview that shows it. For
 * an app rendered in the browser, whose own page has none of it, answered in
 * its place to preview fetchers (`isPreviewAgent`), as from a Vercel Routing
 * Middleware.
 *
 * @param {Object} preview
 * @param {string} preview.title
 * @param {string} [preview.description] Collapsed and cut to 200 characters.
 * @param {string} preview.url The page's own address.
 * @param {string} [preview.image] An absolute URL.
 * @param {string} [preview.siteName]
 * @param {string} [preview.locale] The page's language, such as `it`.
 * @returns {string} An HTML document.
 */
export function previewPage({
  title,
  description = "",
  url,
  image,
  siteName,
  locale = "en",
}) {
  const summary = excerpt(description)
  const meta = {
    robots: "noindex",
    description: summary,
    "og:type": "website",
    "og:site_name": siteName,
    "og:title": title,
    "og:description": summary,
    "og:url": url,
    "og:image": image,
    "twitter:card": image ? "summary_large_image" : "summary",
  }
  const tags = Object.entries(meta)
    .filter(([, content]) => content)
    .map(
      ([key, content]) =>
        `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escapeHTML(content)}" />`,
    )
  return `<!doctype html>
<html lang="${escapeHTML(locale)}">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHTML(siteName ? `${title} — ${siteName}` : title)}</title>
    ${tags.join("\n    ")}
  </head>
  <body>
    <h1>${escapeHTML(title)}</h1>
    ${summary ? `<p>${escapeHTML(summary)}</p>` : ""}
    <p><a href="${escapeHTML(url)}">${escapeHTML(url)}</a></p>
  </body>
</html>
`
}

function excerpt(text) {
  const flat = text.replace(/\s+/g, " ").trim()
  if (flat.length <= DESCRIPTION_LENGTH) return flat
  const cut = flat.slice(START, DESCRIPTION_LENGTH - ELLIPSIS.length)
  return `${cut.trimEnd()}${ELLIPSIS}`
}
