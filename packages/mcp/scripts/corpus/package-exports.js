// What `import ... from "@inglorious/<package>/<subpath>"` can reach, read from a package's
// `exports` map, its source and its type declarations.
import { NONE } from "../../src/numbers.js"
import { apiEntry } from "./api-text.js"
import {
  candidates,
  isSourcePath,
  isTestPath,
  parseExports,
  pickCondition,
  pickTypes,
} from "./parse-exports.js"

const DIST = "dist/"
const ASSET = /\.(css|json|svg|png|woff2?|ttf|webp|jpe?g|gif|ico)$/

/**
 * `{ api, exports, typeExports, assets, wildcards, unknown, unknownSubpaths, noRootEntry }`.
 * `unknownSubpaths` are the entries whose export list could not be read in full.
 */
export function packageExports(folder, manifest, repo) {
  const base = `packages/${folder}`
  const scan = {
    api: {},
    exports: {},
    typeExports: {},
    assets: [],
    wildcards: [],
    unknownSubpaths: [],
    noRootEntry: false,
  }
  const cache = new Map()
  const parseCached = (file) => {
    if (!cache.has(file)) cache.set(file, parseExports(file, repo))
    return cache.get(file)
  }
  for (const [subpath, target] of Object.entries(exportsMap(manifest))) {
    if (subpath === "./package.json") continue
    const entry = pickCondition(target)
    if (subpath === "." && !entry) scan.noRootEntry = true
    else if (entry && ASSET.test(entry)) scan.assets.push(subpath)
    else if (entry && subpath.includes("*"))
      addWildcard(scan, { base, repo, subpath, target, entry, parseCached })
    else if (entry) addEntry(scan, { base, repo, subpath, target, entry })
  }
  const { unknownSubpaths } = scan
  return { ...scan, unknown: unknownSubpaths.length > NONE }
}

function exportsMap({ exports, main, module }) {
  if (typeof exports === "string" || Array.isArray(exports))
    return { ".": exports }
  if (exports && typeof exports === "object") {
    const isMap = Object.keys(exports).some((key) => key.startsWith("."))
    return isMap ? exports : { ".": exports }
  }
  return main || module ? { ".": module ?? main } : {}
}

function addWildcard(
  scan,
  { base, repo, subpath, target, entry, parseCached },
) {
  if (!entry.includes("*")) return
  const [keyPrefix, keySuffix] = subpath.split("*")
  const [targetPrefix, targetSuffix] = entry.replace(/^\.\//, "").split("*")
  scan.wildcards.push(subpath)
  const prefix = `${base}/${targetPrefix}`
  const typesPattern = pickTypes(target)
  for (const path of repo.paths) {
    if (!path.startsWith(prefix) || !path.endsWith(targetSuffix)) continue
    if (!isSourcePath(path) || isTestPath(path)) continue
    const star = path.slice(prefix.length, path.length - targetSuffix.length)
    if (!star) continue
    const result = parseCached(path)
    const concrete = keyPrefix + star + keySuffix
    const forms = [concrete]
    if (keySuffix === "") forms.push(concrete.replace(/\.(m?js|ts|ijs)$/, ""))
    const dts = typesPattern?.includes("*")
      ? `${base}/${typesPattern.replace(/^\.\//, "").replace("*", star)}`
      : null
    const api = apiEntry(dts, path, repo)
    for (const form of forms) {
      if (form === "." || scan.exports[form]) continue
      if (api) scan.api[form] = api
      scan.exports[form] = [...result.names].sort()
      scan.typeExports[form] = [...result.types]
        .filter((type) => !result.names.has(type))
        .sort()
      if (!result.ok) scan.unknownSubpaths.push(form)
    }
  }
}

function addEntry(scan, { base, repo, subpath, target, entry }) {
  const relative = entry.replace(/^\.\//, "")
  const sources = withSrcFallback(`${base}/${relative}`, relative, base)
  const types = pickTypes(target)
  const typeRelative = types?.replace(/^\.\//, "")
  const typeFiles = typeRelative
    ? withSrcFallback(`${base}/${typeRelative}`, typeRelative, base)
    : []

  const js = firstFound(
    sources,
    repo,
    (result) => result.ok || result.names.size || result.types.size,
  )
  const dts = firstFound(typeFiles, repo, () => true)
  const jsFile = sources
    .map((path) =>
      candidates(path).find((c) => repo.pathSet.has(c) && isSourcePath(c)),
    )
    .find(Boolean)
  const dtsFile = typeFiles.find((path) => repo.pathSet.has(path))
  const api = apiEntry(dtsFile ?? null, jsFile ?? null, repo)
  if (api) scan.api[subpath] = api

  const names = new Set([...(js?.names ?? []), ...(dts?.names ?? [])])
  const typeNames = new Set([...(js?.types ?? []), ...(dts?.types ?? [])])
  const complete = js ? js.ok : Boolean(dts?.ok)
  if (!complete) scan.unknownSubpaths.push(subpath)
  scan.exports[subpath] = [...names].sort()
  scan.typeExports[subpath] = [...typeNames]
    .filter((type) => !names.has(type))
    .sort()
}

// A built entry under dist/ is also looked for in src/, where the checkout keeps the source.
function withSrcFallback(path, relative, base) {
  if (!relative.startsWith(DIST)) return [path]
  const inSrc = `${base}/src/${relative.slice(DIST.length)}`
  return [path, inSrc, inSrc.replace(/\.d\.ts$/, ".ts")]
}

function firstFound(files, repo, accept) {
  for (const file of files) {
    const result = parseExports(file, repo)
    if (result.found && accept(result)) return result
  }
  return null
}
