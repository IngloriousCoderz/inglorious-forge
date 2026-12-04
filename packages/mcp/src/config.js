export const SITE = "https://inglorious.dev"
export const REPO = "IngloriousCoderz/inglorious-forge"
export const BRANCH = "main"
export const SERVER_NAME = "inglorious"

/** Longest text a single tool call returns, in characters. */
export const MAX_CHARS = 100_000

/** Largest file the live GitHub fallback of read-file accepts, in characters. */
export const MAX_LIVE_CHARS = 400_000

/** The StackBlitz starters. `command` is the CLI behind each; `file` is the entry the demo opens. */
export const STARTERS = {
  app: {
    command: "pnpm create @inglorious/app",
    file: "src/app/message/index.js",
    open: `${SITE}/new/app`,
  },
  "app-ts": {
    command: "pnpm create @inglorious/app",
    file: "src/app/message/index.ts",
    open: `${SITE}/new/app-ts`,
  },
  game: {
    command: "pnpm create @inglorious/game",
    file: "src/game.ijs",
    open: `${SITE}/new/game`,
  },
  "game-ts": {
    command: "pnpm create @inglorious/game",
    file: "src/game.its",
    open: `${SITE}/new/game-ts`,
  },
}
