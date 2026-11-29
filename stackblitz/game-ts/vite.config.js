import { fileURLToPath } from "node:url"

import babel from "vite-plugin-babel"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [
    babel({
      include: "src/**",
      filter: /\.(ijs|its)$/,
      babelConfig: {
        presets: [
          "@inglorious/inglorious-script",
          [
            "@babel/preset-typescript",
            {
              isTSX: false,
              allExtensions: true,
              onlyRemoveTypeImports: true,
            },
          ],
        ],
      },
    }),
  ],

  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },

  test: { environment: "jsdom" },
})
