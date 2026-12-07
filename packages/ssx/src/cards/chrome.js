import { execFile } from "node:child_process"
import { existsSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { promisify } from "node:util"

import { CARD_HEIGHT, CARD_WIDTH } from "./document.js"

const run = promisify(execFile)

const RENDER_BUDGET_MS = 5000 // virtual time for fonts and images to load

// Blink's values for `prefers-color-scheme`, which otherwise follows the system.
const COLOR_SCHEMES = { dark: 0, light: 1 }

const CHROME_PATHS = {
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ],
  linux: [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ],
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ],
}

/**
 * Finds a Chrome or Chromium binary: the given one, `CHROME_PATH`, or the usual
 * places for the platform.
 *
 * @param {string} [chromePath] - A binary to use.
 * @returns {string} The path of the binary.
 * @throws {Error} If there is none.
 */
export function findChrome(chromePath) {
  const candidates = [
    chromePath,
    process.env.CHROME_PATH,
    ...(CHROME_PATHS[process.platform] ?? []),
  ].filter(Boolean)
  const found = candidates.find((candidate) => existsSync(candidate))

  if (!found) {
    throw new Error(
      "Chrome not found: install Chrome or Chromium, or set CHROME_PATH.",
    )
  }

  return found
}

/**
 * Takes a picture of an HTML page with headless Chrome.
 *
 * @param {string} chrome - The Chrome binary.
 * @param {string} page - The HTML file.
 * @param {string} image - The PNG file to write.
 * @param {Object} [options]
 * @param {number} [options.width=1200] - The width of the image, in pixels.
 * @param {number} [options.height=630] - The height of the image, in pixels.
 * @param {"light" | "dark"} [options.colorScheme="light"] - The `prefers-color-scheme` the page sees.
 */
export async function screenshot(
  chrome,
  page,
  image,
  { width = CARD_WIDTH, height = CARD_HEIGHT, colorScheme = "light" } = {},
) {
  await run(chrome, [
    "--headless",
    "--disable-gpu",
    "--hide-scrollbars",
    "--allow-file-access-from-files", // fonts and images from public/
    "--force-device-scale-factor=1",
    `--blink-settings=preferredColorScheme=${COLOR_SCHEMES[colorScheme]}`,
    `--window-size=${width},${height}`,
    `--virtual-time-budget=${RENDER_BUDGET_MS}`,
    `--screenshot=${image}`,
    pathToFileURL(page).href,
  ])
}
