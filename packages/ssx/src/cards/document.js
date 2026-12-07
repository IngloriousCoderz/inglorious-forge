import { render } from "@lit-labs/ssr"
import { collectResult } from "@lit-labs/ssr/lib/render-result.js"

export const CARD_WIDTH = 1200
export const CARD_HEIGHT = 630

/**
 * Turns a card into the HTML document Chrome takes a picture of.
 *
 * @param {Object} card
 * @param {string | import("lit-html").TemplateResult} card.body - The content of the card.
 * @param {string} [card.css=""] - The card's styles.
 * @param {string} [card.lang="en"] - The card's language.
 * @param {number} [card.width=1200] - The width of the image, in pixels.
 * @param {number} [card.height=630] - The height of the image, in pixels.
 * @param {string} assetsUrl - The URL relative URLs resolve against, ending with a slash.
 * @returns {Promise<string>} The HTML document.
 */
export async function toDocument(
  { body, css = "", lang = "en", width = CARD_WIDTH, height = CARD_HEIGHT },
  assetsUrl,
) {
  const content =
    typeof body === "string" ? body : await collectResult(render(body))

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<base href="${assetsUrl}">
<style>
html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
${css}
</style>
</head>
<body>${content}</body>
</html>`
}
