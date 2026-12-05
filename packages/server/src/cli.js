#!/usr/bin/env node
import path from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"

import { createServer } from "./server.js"

const DEFAULT_PORT = 3000
// With no game, clients build the world with their own `add` events, as the engine docs' demo does.
const EMPTY_GAME = { types: {}, entities: {} }

const [, , gameFilePath] = process.argv
const game = gameFilePath ? await loadGame(gameFilePath) : EMPTY_GAME

const server = createServer({ game })
const port = await server.listen(Number(process.env.PORT ?? DEFAULT_PORT))
process.stdout.write(`Inglorious Server listening on ws://localhost:${port}\n`)

if (!gameFilePath) {
  process.stdout.write(
    "No game given: starting an empty one (usage: inglorious-server [game.js])\n",
  )
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close().then(() => process.exit()))
}

/** Resolved against where the command runs, not this package's folder. */
async function loadGame(gameFilePath) {
  const gameUrl = pathToFileURL(path.resolve(process.cwd(), gameFilePath))
  const { default: game } = await import(gameUrl.href)
  return game
}
