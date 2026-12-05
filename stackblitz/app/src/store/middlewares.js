import { createDevtools } from "@inglorious/store/client/devtools.js"

export const middlewares = []

if (import.meta.env.DEV) {
  middlewares.push(createDevtools().middleware)
}
