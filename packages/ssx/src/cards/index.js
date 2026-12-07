import { existsSync } from "node:fs"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"

import { createServer } from "vite"

import { createViteConfig } from "../build/vite-config.js"
import { loadConfig } from "../utils/config.js"
import { findChrome, screenshot } from "./chrome.js"
import { toDocument } from "./document.js"

const CARDS_FILES = ["social-cards.js", "social-cards.ts"]

/**
 * Renders the social cards of `src/social-cards.js` to PNG, with headless Chrome.
 *
 * The module default-exports an array of cards, or a function returning one,
 * possibly async. Each card has a `file` name, a `body` (an HTML string or a lit
 * template) and optionally `css`, `lang`, `width` and `height` (1200×630 by
 * default, the Open Graph size) and `colorScheme` (`"light"` by default). The module loads through Vite, as pages do, so
 * it can import components and aliases, and CSS with `?inline`. Relative URLs in
 * a card resolve against `public/`, so it can use the site's fonts and images.
 *
 * @param {Object} [options]
 * @param {string} [options.rootDir="."] - The project root.
 * @param {string} [options.outDir] - Where to write the images: `public/` by default.
 * @param {string} [options.cardsPath] - The cards module, relative to `src/`.
 * @param {string} [options.chromePath] - The Chrome binary: `CHROME_PATH` or the usual places by default.
 * @returns {Promise<string[]>} The paths of the images written.
 */
export async function cards(options = {}) {
  const config = await loadConfig(options)
  const mergedOptions = { ...config, ...options }
  const { rootDir = ".", cardsPath, chromePath } = mergedOptions

  const publicDir = path.resolve(rootDir, mergedOptions.publicDir ?? "public")
  // Not the config's `outDir`, which is where the site is built.
  const outDir = path.resolve(options.outDir ?? publicDir)
  const cardsFile = resolveCardsFile(rootDir, cardsPath)
  const chrome = findChrome(chromePath)

  const vite = await createServer({
    ...createViteConfig(mergedOptions),
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
    logLevel: "error",
  })

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), "ssx-cards-"))
  const assetsUrl = `${pathToFileURL(publicDir).href}/`
  const written = []

  try {
    const { default: exported } = await vite.ssrLoadModule(cardsFile)
    const list = typeof exported === "function" ? await exported() : exported
    await fs.mkdir(outDir, { recursive: true })

    for (const card of list) {
      const page = path.join(workDir, `${path.parse(card.file).name}.html`)
      const image = path.join(outDir, card.file)
      await fs.writeFile(page, await toDocument(card, assetsUrl))
      await screenshot(chrome, page, image, card)
      console.log(`🖼️  ${path.relative(process.cwd(), image)}`)
      written.push(image)
    }
  } finally {
    await vite.close()
    await fs.rm(workDir, { recursive: true, force: true })
  }

  return written
}

/**
 * Finds the cards module: the given one, or `src/social-cards.js` or `.ts`.
 *
 * @param {string} rootDir - The project root.
 * @param {string} [cardsPath] - The cards module, relative to `src/`.
 * @returns {string} The absolute path of the module.
 * @throws {Error} If there is no cards module.
 */
export function resolveCardsFile(rootDir, cardsPath) {
  const srcDir = path.resolve(rootDir, "src")
  const candidates = (cardsPath ? [cardsPath] : CARDS_FILES).map((file) =>
    path.resolve(srcDir, file),
  )
  const found = candidates.find((file) => existsSync(file))

  if (!found) {
    throw new Error(
      `No social cards found: create ${path.relative(process.cwd(), candidates[0])}`,
    )
  }

  return found
}
