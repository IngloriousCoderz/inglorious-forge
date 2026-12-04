// Reads the names a module exports, from its source or its .d.ts, following relative re-exports.
import { FIRST, NEXT, NONE, NOT_FOUND } from "../../src/numbers.js"
import {
  matchClose,
  patternNames,
  scanDeclarators,
  splitTop,
  stripComments,
} from "./scan.js"

const MAX_DEPTH = 6
const SOURCE_EXTENSIONS = [
  ".js",
  ".ts",
  ".jsx",
  ".tsx",
  ".mjs",
  ".ijs",
  ".its",
  ".d.ts",
]
const DECLARATION =
  /^(?:declare\s+)?(?:abstract\s+)?(?:async\s+)?(?<kind>const\s+enum|enum|function\s*\*?|class|interface|type|namespace|module)\s*\*?\s*(?<name>[\w$]+)/
const TYPE_KINDS = new Set(["interface", "type"])

export function isSourcePath(path) {
  return /\.(m?js|ts|ijs)$/.test(path)
}

export function isTestPath(path) {
  return (
    /\.d\.ts$/.test(path) ||
    /\.(test|spec)\./.test(path) ||
    /(^|\/)(__tests__|__mocks__|tests?)\//.test(path)
  )
}

/** The files a bare path could mean: itself, other extensions, or a folder index. */
export function candidates(path) {
  const bare = path.replace(/\.d\.ts$|\.(m?js|jsx|ts|tsx|mts)$/, "")
  return [
    path,
    ...SOURCE_EXTENSIONS.map((extension) => bare + extension),
    ...SOURCE_EXTENSIONS.map((extension) => `${path}/index${extension}`),
  ]
}

export function joinPath(base, relative) {
  const out = base.split("/").slice(FIRST, NOT_FOUND)
  for (const segment of relative.split("/")) {
    if (segment === "." || segment === "") continue
    if (segment === "..") out.pop()
    else out.push(segment)
  }
  return out.join("/")
}

/** `{ names, types, ok, found }`: ok is false when some export could not be resolved. */
export function parseExports(file, repo, depth = NONE, seen = new Set()) {
  const result = { names: new Set(), types: new Set(), ok: true, found: false }
  if (depth > MAX_DEPTH || seen.has(file)) return result
  seen.add(file)
  const real = candidates(file).find((path) => repo.pathSet.has(path))
  if (!real) {
    result.ok = false
    return result
  }
  result.found = true
  const text = stripComments(repo.read(real))
  for (const match of text.matchAll(/(?<![\w$.])export(?![\w$])/g)) {
    const start = match.index + match[FIRST].length
    if (!readExport(text, start, { real, repo, depth, seen, result }))
      result.ok = false
  }
  return result
}

/** The type declarations of a `types` condition, wherever it sits in an exports value. */
export function pickTypes(value) {
  if (Array.isArray(value)) return firstOf(value, pickTypes)
  if (!value || typeof value !== "object") return null
  if (typeof value.types === "string") return value.types
  return firstOf(Object.values(value), pickTypes)
}

/** The runtime file of an exports value, preferring import over require. */
export function pickCondition(value) {
  if (typeof value === "string") return value
  if (Array.isArray(value)) return firstOf(value, pickCondition)
  if (!value || typeof value !== "object") return null
  for (const key of ["import", "default", "module", "node", "require"]) {
    if (key in value) {
      const found = pickCondition(value[key])
      if (found) return found
    }
  }
  const others = Object.entries(value).filter(([key]) => key !== "types")
  return firstOf(
    others.map(([, item]) => item),
    pickCondition,
  )
}

function firstOf(items, pick) {
  for (const item of items) {
    const found = pick(item)
    if (found) return found
  }
  return null
}

// Reads the export statement whose keyword ends at `start`; false when it cannot be resolved.
function readExport(text, start, context) {
  const { result } = context
  let rest = text.slice(start).replace(/^\s+/, "")
  const at = text.length - rest.length
  const typeMark = /^type\s*(?=[{*])/.exec(rest)
  if (typeMark) rest = rest.slice(typeMark[FIRST].length)
  const typeOnly = Boolean(typeMark)
  const add = (name, isType) => (isType ? result.types : result.names).add(name)
  if (/^default(?![\w$])/.test(rest)) {
    result.names.add("default")
    return true
  }
  if (rest[FIRST] === "*") return readStar(rest, typeOnly, add, context)
  if (rest[FIRST] === "{") return readBraces(rest, typeOnly, add)
  const declaration = DECLARATION.exec(rest)
  if (declaration) {
    add(declaration.groups.name, TYPE_KINDS.has(declaration.groups.kind))
    return true
  }
  const variable = /^(?:declare\s+)?(?:const|let|var)\s+/.exec(rest)
  if (variable) return readVariable(text, at + variable[FIRST].length, result)
  return false // export = ..., export import ..., and the like
}

function readStar(rest, typeOnly, add, { real, repo, depth, seen, result }) {
  const namespace = /^\*\s*as\s+(?<name>[\w$]+)\s+from\s*["']/.exec(rest)
  if (namespace) {
    add(namespace.groups.name, typeOnly)
    return true
  }
  const source = /^\*\s*from\s*["'](?<from>[^"']+)["']/.exec(rest)?.groups.from
  if (!source?.startsWith(".")) return false
  const inner = parseExports(joinPath(real, source), repo, depth + NEXT, seen)
  for (const name of inner.names) if (name !== "default") add(name, typeOnly)
  for (const name of inner.types) result.types.add(name)
  return inner.ok
}

function readBraces(rest, typeOnly, add) {
  const close = matchClose(rest, FIRST)
  if (close === NOT_FOUND) return false
  let ok = true
  for (const item of splitTop(rest.slice(NEXT, close))) {
    let text = item.trim()
    if (!text) continue
    let isType = typeOnly
    if (/^type\s+(?!as\b)/.test(text)) {
      isType = true
      text = text.replace(/^type\s+/, "")
    }
    const pair =
      /^(?:[\w$]+|"[^"]*"|'[^']*')(?:\s+as\s+(?<alias>[\w$]+|"[^"]*"|'[^']*'))?$/.exec(
        text,
      )
    if (!pair) {
      ok = false
      continue
    }
    add((pair.groups.alias ?? text).replace(/^["']|["']$/g, ""), isType)
  }
  return ok
}

function readVariable(text, start, result) {
  let target
  let after
  if (text[start] === "{" || text[start] === "[") {
    const end = matchClose(text, start)
    if (end === NOT_FOUND) return false
    target = text.slice(start, end + NEXT)
    after = end + NEXT
  } else {
    const identifier = /^[\w$]+/.exec(text.slice(start))
    if (!identifier) return false
    target = identifier[FIRST]
    after = start + target.length
  }
  const found = []
  let ok = patternNames(target, found)
  ok = scanDeclarators(text, after, found).ok && ok
  for (const name of found) result.names.add(name)
  return ok
}
