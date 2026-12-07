#!/usr/bin/env node
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { Command } from "commander"

import { build } from "../src/build/index.js"
import { cards } from "../src/cards/index.js"
import { dev } from "../src/dev/index.js"
import { serve } from "../src/serve/index.js"
import { ssr } from "../src/ssr/index.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const packageJson = JSON.parse(
  await readFile(path.join(__dirname, "../package.json"), "utf-8"),
)

const program = new Command()

program
  .name("ssx")
  .description("Static Site Xecution for @inglorious/web")
  .version(packageJson.version)

program
  .command("dev")
  .description("Start development server with hot reload")
  .option("-c, --config <file>", "config file name", "site.config.js")
  .option("-r, --root <dir>", "root directory", ".")
  .option("-p, --port <port>", "dev server port (default: 3000)")
  .action(async (options) => {
    const cwd = process.cwd()
    const rootDir = path.resolve(cwd, options.root)
    const configPath = resolveConfigFile(rootDir, options.config)
    const port = options.port ? Number(options.port) : undefined

    try {
      await dev({
        ...options,
        config: undefined,
        root: undefined,
        configPath,
        rootDir,
        port,
      })
    } catch (error) {
      console.error("Dev server failed:", error)
      process.exit(1)
    }
  })

program
  .command("build")
  .description("Build site from pages directory")
  .option("-c, --config <file>", "config file name", "site.config.js")
  .option("-r, --root <dir>", "root directory", ".")
  .option("-o, --out <dir>", "output directory", "dist")
  .option("-i, --incremental", "enable incremental builds", true)
  .option("-f, --force", "force clean build (ignore cache)", false)
  .action(async (options) => {
    const cwd = process.cwd()
    const rootDir = path.resolve(cwd, options.root)
    const configPath = resolveConfigFile(rootDir, options.config)
    const outDir = path.resolve(cwd, options.out)

    try {
      await build({
        ...options,
        config: undefined,
        root: undefined,
        out: undefined,
        configPath,
        rootDir,
        outDir,
      })
    } catch (error) {
      console.error("Build failed:", error)
      process.exit(1)
    }
  })

program
  .command("serve")
  .description("Serve production build with API routes")
  .option("-c, --config <file>", "config file name", "site.config.js")
  .option("-r, --root <dir>", "root directory", ".")
  .option("-o, --out <dir>", "output directory", "dist")
  .option("-p, --port <port>", "server port (default: 3000)")
  .action(async (options) => {
    const cwd = process.cwd()
    const rootDir = path.resolve(cwd, options.root)
    const configPath = resolveConfigFile(rootDir, options.config)
    const outDir = path.resolve(cwd, options.out)
    const port = options.port ? Number(options.port) : undefined

    try {
      await serve({
        ...options,
        config: undefined,
        root: undefined,
        out: undefined,
        configPath,
        rootDir,
        outDir,
        port,
      })
    } catch (error) {
      console.error("Server failed:", error)
      process.exit(1)
    }
  })

program
  .command("ssr")
  .description("Start an SSR runtime server that renders pages on demand")
  .option("-c, --config <file>", "config file name", "site.config.js")
  .option("-r, --root <dir>", "root directory", ".")
  .option("-p, --port <port>", "server port (default: 3000)")
  .action(async (options) => {
    const cwd = process.cwd()
    const rootDir = path.resolve(cwd, options.root)
    const configPath = resolveConfigFile(rootDir, options.config)
    const port = options.port ? Number(options.port) : undefined

    try {
      await ssr({
        ...options,
        config: undefined,
        root: undefined,
        configPath,
        rootDir,
        port,
      })
    } catch (error) {
      console.error("SSR server failed:", error)
      process.exit(1)
    }
  })

program
  .command("cards")
  .description("Render the social cards of src/social-cards.js to PNG")
  .option("-c, --config <file>", "config file name", "site.config.js")
  .option("-r, --root <dir>", "root directory", ".")
  .option("-o, --out <dir>", "output directory (default: public)")
  .option("--cards <file>", "cards module, relative to src/")
  .option("--chrome <path>", "Chrome binary (default: CHROME_PATH or found)")
  .action(async (options) => {
    const cwd = process.cwd()
    const rootDir = path.resolve(cwd, options.root)
    const configPath = resolveConfigFile(rootDir, options.config)
    const outDir = options.out ? path.resolve(cwd, options.out) : undefined

    try {
      await cards({
        configPath,
        rootDir,
        outDir,
        cardsPath: options.cards,
        chromePath: options.chrome,
      })
    } catch (error) {
      console.error("Social cards failed:", error.message)
      process.exit(1)
    }
  })

program.parse()

function resolveConfigFile(rootDir, configFile) {
  if (configFile === "site.config.js") {
    const jsPath = path.resolve(rootDir, "src", "site.config.js")
    const tsPath = path.resolve(rootDir, "src", "site.config.ts")

    if (!existsSync(jsPath) && existsSync(tsPath)) {
      return "site.config.ts"
    }
  }
  return configFile
}
