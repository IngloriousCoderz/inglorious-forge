import { existsSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"

const CONFIG_FILES = ["screenshots.config.js", "screenshots.config.mjs"]
const DEFAULTS = {
  out: "screenshots",
  browser: "chrome",
  viewport: { width: 900, height: 700 },
  settle: 1000,
  // Vite re-optimising on the first visit, which the reload in `open` gets past
  ignore: ["Outdated Optimize Dep"],
}
const OUTDATED = 504
const DEFAULT_SCALE = 1
const ANY_PORT = 0

/**
 * Plays moments of the game in the installed Chrome and saves screenshots of them,
 * to see a change without playing it by hand; it fails if a page logs an error, so
 * it doubles as a smoke test. It starts the project's own Vite dev server.
 *
 * The moments are the `scenarios` of `screenshots.config.js`, each a function given
 * `{ page, at, shoot, name }`: `page` is Playwright's, already open and settled at the
 * scenario's `address(name)`; `at(x, z)` turns a point of the game's world (`world`,
 * with z growing upwards, as the engine draws it) into a point on the page, for
 * `page.mouse`; `shoot(label, clip?)` saves `<out>/<label>.png`. `before` runs ahead
 * of every scenario (past a title card, say); `scale(name)` is a scenario's pixel
 * ratio, for close-ups.
 *
 * @param {Object} [options]
 * @param {string} [options.root] - The project. The current directory by default.
 * @param {string[]} [options.names] - The scenarios to play; all of them when empty.
 * @param {(line: string) => void} [options.log] - Told each scenario's name and each file saved.
 * @returns {Promise<string[]>} The screenshots saved.
 */
export async function screenshots({
  root = process.cwd(),
  names = [],
  log = () => {},
} = {}) {
  const config = { ...DEFAULTS, ...(await readConfig(root)) }
  const scenarios = pickScenarios(config.scenarios, names)
  const out = path.join(root, config.out)
  mkdirSync(out, { recursive: true })

  const { createServer } = await importFrom(root, "vite")
  const { chromium } = await import("playwright-core")
  const server = await createServer({
    root,
    logLevel: "error",
    server: { port: ANY_PORT },
  })
  await server.listen()
  const [url] = server.resolvedUrls.local
  const browser = await chromium.launch({
    channel: config.browser,
    headless: true,
  })
  const errors = []
  const saved = []

  try {
    for (const name of scenarios) {
      const page = await browser.newPage({
        viewport: config.viewport,
        deviceScaleFactor: config.scale?.(name) ?? DEFAULT_SCALE,
      })
      page.on("pageerror", (error) => errors.push(`${name}: ${error}`))
      page.on("console", (message) => {
        const text = message.text()
        if (message.type() !== "error" || isIgnored(text, config.ignore)) return
        errors.push(`${name}: ${text}`)
      })

      await open(page, new URL(config.address?.(name) ?? "", url).href, config)
      const at = config.world
        ? worldToPage(await page.locator("canvas").boundingBox(), config.world)
        : (x, y) => [x, y]
      const shoot = async (label, clip) => {
        const file = path.join(out, `${label}.png`)
        await page.screenshot({ path: file, clip })
        saved.push(file)
        log(`  ${path.relative(root, file)}`)
      }

      log(name)
      const context = { page, at, shoot, name }
      await config.before?.(context)
      await config.scenarios[name](context)
      await page.close()
    }
  } finally {
    await browser.close()
    await server.close()
  }

  if (errors.length) {
    throw new Error(`The page logged errors:\n${errors.join("\n")}`)
  }
  return saved
}

/**
 * The scenarios to play, in the order asked for, or all of them; an unknown name
 * is an error that lists the known ones.
 */
export function pickScenarios(scenarios = {}, names = []) {
  const known = Object.keys(scenarios)
  const unknown = names.filter((name) => !known.includes(name))
  if (unknown.length) {
    throw new Error(
      `Unknown scenarios: ${unknown.join(", ")}. Available: ${known.join(", ")}.`,
    )
  }
  return names.length ? names : known
}

/**
 * Turns a point of the game's world into one on the page: the world fills the
 * canvas's `box` as large as it fits, keeping its shape, and z grows upwards.
 *
 * @param {{ x: number, y: number, width: number, height: number }} box - The canvas on the page.
 * @param {{ width: number, depth: number }} world - The game's world.
 * @returns {(x: number, z: number) => [number, number]}
 */
export function worldToPage(box, { width, depth }) {
  const scale = Math.min(box.width / width, box.height / depth)
  return (x, z) => [box.x + x * scale, box.y + (depth - z) * scale]
}

/** Whether a console error is one of those `ignore` lets pass. */
export function isIgnored(text, ignore = []) {
  return ignore.some((pattern) =>
    typeof pattern === "string" ? text.includes(pattern) : pattern.test(text),
  )
}

/**
 * Opens a page and lets it settle. The first visit after a dependency change can
 * hit Vite while it re-optimises (a 504); one reload is enough.
 */
async function open(page, address, { settle }) {
  let outdated = false
  const watch = (response) => {
    if (response.status() === OUTDATED) outdated = true
  }
  page.on("response", watch)
  await page.goto(address, { waitUntil: "networkidle" })
  if (outdated) await page.reload({ waitUntil: "networkidle" })
  page.off("response", watch)
  await page.waitForTimeout(settle)
}

async function readConfig(root) {
  const file = CONFIG_FILES.map((name) => path.join(root, name)).find(
    (candidate) => existsSync(candidate),
  )
  if (!file) {
    throw new Error(
      "No screenshots config found: add screenshots.config.js with the scenarios to play",
    )
  }
  const { default: config } = await import(pathToFileURL(file).href)
  return config
}

/** A package as the project has it, not as this one would find it. */
async function importFrom(root, name) {
  const require = createRequire(path.join(root, "package.json"))
  return import(pathToFileURL(require.resolve(name)).href)
}
