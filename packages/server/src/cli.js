#!/usr/bin/env node
import path from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"

import { createServer } from "./server.js"

const DEFAULT_PORT = 3000
const ERROR_CODE = 1

const [, , gameFilePath] = process.argv
if (!gameFilePath) {
  console.error("Usage: inglorious-server <game.js>   (PORT sets the port)")
  process.exit(ERROR_CODE)
}

// Resolved against where the command runs, not this package's folder.
const gameUrl = pathToFileURL(path.resolve(process.cwd(), gameFilePath))
const { default: game } = await import(gameUrl.href)

const server = createServer({ game })
const port = await server.listen(Number(process.env.PORT ?? DEFAULT_PORT))
process.stdout.write(`Inglorious Server listening on ws://localhost:${port}\n`)

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close().then(() => process.exit()))
}
