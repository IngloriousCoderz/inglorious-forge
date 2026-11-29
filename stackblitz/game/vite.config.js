import { fileURLToPath } from "node:url"

import babel from "vite-plugin-babel"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [
    babel({
      include: "src/**",
      filter: /\.ijs$/,
      babelConfig: {
        presets: ["@inglorious/inglorious-script"],
      },
    }),
  ],

  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },

  test: { environment: "jsdom" },
})
