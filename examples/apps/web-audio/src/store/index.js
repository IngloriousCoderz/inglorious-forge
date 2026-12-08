import { createStore } from "@inglorious/store"

import { entities } from "./entities.js"
import { middlewares } from "./middlewares.js"
import { Player } from "./player.js"

export const store = createStore({
  types: { Player },
  entities,
  middlewares,
})
