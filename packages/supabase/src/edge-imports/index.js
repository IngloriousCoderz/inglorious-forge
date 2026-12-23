import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const FUNCTIONS_DIR = path.join("supabase", "functions")
// Whatever range or version an import names.
const EDGE_IMPORT = /npm:@inglorious\/supabase@[^/"']+\/edge/g
const SOURCE_FILE = /\.(ts|tsx|js|mjs)$/
const OWN_PACKAGE = new URL("../../package.json", import.meta.url)

/**
 * Points every import of `@inglorious/supabase/edge` in the Edge Functions at
 * `version`, by default this package's own, the one the app installed: Deno
 * reads the imports, not package.json, and a caret range on a 0.x version
 * never reaches the next minor.
 *
 * @param {{ cwd?: string, version?: string }} [options]
 * @returns {{ range: string, files: string[] }} The range, and the files
 *   changed, relative to `cwd`.
 */
export function pinEdgeImports({
  cwd = process.cwd(),
  version = JSON.parse(readFileSync(OWN_PACKAGE, "utf8")).version,
} = {}) {
  const functionsDir = path.join(cwd, FUNCTIONS_DIR)
  if (!existsSync(functionsDir)) {
    throw new Error(`No ${FUNCTIONS_DIR} here: run it from the app's folder`)
  }
  const range = `^${version}`
  const pinned = `npm:@inglorious/supabase@${range}/edge`
  const files = sourceFiles(functionsDir).filter((file) => {
    const source = readFileSync(file, "utf8")
    const next = source.replace(EDGE_IMPORT, pinned)
    if (next === source) return false
    writeFileSync(file, next)
    return true
  })
  return { range, files: files.map((file) => path.relative(cwd, file)) }
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return entry.name === "node_modules" ? [] : sourceFiles(full)
    }
    return SOURCE_FILE.test(entry.name) ? [full] : []
  })
}
