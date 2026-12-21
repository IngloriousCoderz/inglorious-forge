import { readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { hmr } from "@inglorious/vite-plugin-hmr"
import { vue } from "@inglorious/vite-plugin-vue"
import { minifyTemplateLiterals } from "rollup-plugin-minify-template-literals"
import { defineConfig } from "vite"
import { ViteImageOptimizer } from "vite-plugin-image-optimizer"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const { version, native } = JSON.parse(
  readFileSync(path.resolve(__dirname, "package.json"), "utf8"),
)

export default defineConfig({
  define: {
    "process.env": {},
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(version),
    // Where links shared from the native app point (appUrl in @inglorious/web/app).
    "import.meta.env.VITE_APP_URL": JSON.stringify(
      native?.appLinks?.domain ? `https://${native.appLinks.domain}` : "",
    ),
  },

  plugins: [ViteImageOptimizer(), vue(), hmr()],

  build: {
    rollupOptions: {
      plugins: [minifyTemplateLiterals()],
    },
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
})
