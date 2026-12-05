import { createDevtools } from "@inglorious/store/client/devtools.js"

export const middlewares = []

if (window.process.env === "development") {
  middlewares.push(createDevtools().middleware)
}
