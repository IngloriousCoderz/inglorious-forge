import { defineConfig } from "vite"
import babel from "vite-plugin-babel"

export default defineConfig({
  define: { "process.env": {} },

  plugins: [
    babel({
      include: /[\\/]src[\\/].*\.(ijs|its)$/,

      babelConfig: {
        presets: [
          "@inglorious/inglorious-script",
          [
            "@babel/preset-typescript",
            {
              ignoreExtensions: true,
              onlyRemoveTypeImports: true,
            },
          ],
        ],
      },
    }),
  ],
})
