import { multiplayerMiddleware } from "@inglorious/store/client/multiplayer-middleware.js"
import { createDevtools } from "@inglorious/store/client/devtools.js"

export const middlewares = [
  multiplayerMiddleware({ blacklist: ["inputChange", "filterChange"] }),
]

if (import.meta.env.DEV) {
  middlewares.push(createDevtools().middleware)
}
