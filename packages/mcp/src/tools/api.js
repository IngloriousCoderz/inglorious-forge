import { findPackage, loadCorpus } from "../corpus/load.js"
import { bestDoc } from "../corpus/search.js"
import { FIRST, NEXT, NONE, NOT_FOUND } from "../numbers.js"
import { escapeRegExp } from "../text.js"

const COMMIT_LENGTH = 7
const SPEC_MAX = 12_000
const TOTAL_MAX = 40_000
const MIN_BODY_BUDGET = 1500
const FIXED_OVERHEAD = 400
const MAX_LISTED_SUBPATHS = 40
const MAX_LISTED_NAMES = 80
const MAX_DECLARED_NAMES = 60
const EXAMPLES_SHOWN = 2
const SEPARATOR_LENGTH = 2
const DECLARATION =
  /^(?:export\s+)?(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:interface|type|function\*?|const|let|var|class|enum|namespace)\s+(?<name>[\w$]+)/

/** The API of the given import specifiers as text; `names` narrows each to those declarations. */
export function getApiText(specs, names = []) {
  const corpus = loadCorpus()
  const budget = Math.min(
    SPEC_MAX,
    Math.floor(TOTAL_MAX / Math.max(NEXT, specs.length)),
  )
  let text = specs
    .map((spec) => describeSpec(corpus, spec, names, budget))
    .join("\n\n")
  if (text.length > TOTAL_MAX) {
    text = `${text.slice(FIRST, TOTAL_MAX)}\n[truncated at ${TOTAL_MAX} chars. Pass names to focus, or fewer specs.]`
  }
  const focus = names.length ? ` Focused on: ${names.join(", ")}.` : ""
  return `API from the offline corpus (commit ${corpus.commit.slice(FIRST, COMMIT_LENGTH)}).${focus}\n\n${text}`
}

function describeSpec(corpus, spec, names, budget) {
  const parsed = /^(@inglorious\/)?(?<pkg>[^/\s]+)(?:\/(?<sub>.+))?$/.exec(
    spec.trim(),
  )
  if (!parsed)
    return `## ${spec}\nNot an import specifier. Use "@inglorious/<pkg>[/<subpath>]".`
  const pkg = findPackage(corpus, parsed.groups.pkg)
  if (!pkg) {
    const known = corpus.packages
      .filter((item) => Object.keys(item.exports).length)
      .map((item) => item.name)
    return `## ${spec}\nUnknown package "${parsed.groups.pkg}". Known: ${known.join(", ")}.`
  }
  const resolved = resolveSub(
    pkg,
    (parsed.groups.sub ?? "").replace(/\.js$/, ""),
  )
  if (!resolved) return `## ${spec}\n${unknownSubpath(pkg)}`
  return describeEntry(corpus, pkg, resolved, names, budget)
}

function unknownSubpath(pkg) {
  const keys = Object.keys(pkg.exports).filter((key) => key !== ".")
  const shown = keys
    .slice(FIRST, MAX_LISTED_SUBPATHS)
    .map((key) => key.slice(SEPARATOR_LENGTH).replace(/\.js$/, ""))
  const more =
    keys.length > MAX_LISTED_SUBPATHS
      ? `, ${keys.length - MAX_LISTED_SUBPATHS} more`
      : ""
  const root = pkg.exports["."] ? "a root entry and " : ""
  return `Unknown subpath. ${pkg.npm} has ${root}subpaths: ${shown.join(", ")}${more}.`
}

function describeEntry(corpus, pkg, { key, note: aliasNote }, names, budget) {
  const label = key === "." ? pkg.npm : `${pkg.npm}${key.slice(NEXT)}`
  const out = [`## ${label}${aliasNote ? `  (${aliasNote})` : ""}`]
  const runtime = pkg.exports[key] ?? []
  const types = pkg.typeExports?.[key] ?? []
  out.push(
    `runtime exports: ${runtime.length ? list(runtime) : "(none found)"}`,
  )
  if (types.length) out.push(`type-only exports: ${list(types)}`)
  const links = linksFor(corpus, pkg, label, key, names)
  const { kind, body, note } = pickBody(pkg.api?.[key], names)
  const fixed =
    out.join("\n").length +
    links.join("\n").length +
    note.length +
    FIXED_OVERHEAD
  const fit = body
    ? fitChunks(body, Math.max(MIN_BODY_BUDGET, budget - fixed))
    : { text: "", omitted: NONE }
  if (fit.text) out.push(`${kind}:`, "```ts", fit.text, "```")
  if (fit.omitted) {
    const sample = runtime[FIRST] ?? "Name"
    out.push(
      `[truncated: ${fit.omitted} more declaration(s) omitted. Pass names (for example ["${sample}"]) to get just those and the types they use.]`,
    )
  }
  if (note) out.push(note)
  out.push(...links)
  return out.join("\n")
}

function pickBody(api, names) {
  if (api?.dts) {
    const kind = "TypeScript declarations (public .d.ts, local imports inlined)"
    if (!names.length) return { kind, body: api.dts, note: "" }
    const picked = pickDecls(api.dts, names)
    const shown = picked.available.slice(FIRST, MAX_DECLARED_NAMES).join(", ")
    const more = picked.available.length > MAX_DECLARED_NAMES ? ", ..." : ""
    const note = picked.missing.length
      ? `Not found as top-level declarations: ${picked.missing.join(", ")}. Declared names: ${shown}${more}.`
      : ""
    return { kind, body: picked.text || api.dts, note }
  }
  if (api?.js) return pickSignatures(api.js, names)
  return {
    kind: "",
    body: "",
    note: "No type declarations or signatures stored for this entry. Use read-doc / get-example.",
  }
}

function pickSignatures(js, names) {
  const kind = "No .d.ts; exported signatures with JSDoc from the JS source"
  if (!names.length) return { kind, body: js, note: "" }
  const parts = js.split(/\n\n(?=\S)/).filter((part) => {
    const signature = part.split("\n").pop() ?? ""
    return names.some((name) =>
      new RegExp(`(?<![\\w$])${escapeRegExp(name)}(?![\\w$])`).test(signature),
    )
  })
  if (parts.length) return { kind, body: parts.join("\n\n"), note: "" }
  return {
    kind,
    body: js,
    note: `None of ${names.join(", ")} found in the signatures; showing all.`,
  }
}

function list(names) {
  if (names.length <= MAX_LISTED_NAMES) return names.join(", ")
  return `${names.slice(FIRST, MAX_LISTED_NAMES).join(", ")}, ... ${names.length - MAX_LISTED_NAMES} more`
}

function linksFor(corpus, pkg, spec, key, names) {
  const out = []
  const sub =
    key === "." ? "" : key.slice(SEPARATOR_LENGTH).replace(/\.js$/, "")
  const query = [
    ...names,
    ...(sub ? sub.split("/") : []),
    pkg.name,
    "api",
  ].join(" ")
  const doc = bestDoc(query, pkg.name)
  if (doc) out.push(`doc: ${doc.title} - read-doc ${doc.url}`)
  const importer = new RegExp(`["']${escapeRegExp(spec)}(?:\\.js)?["']`)
  const size = (example) =>
    example.files.reduce((total, file) => total + file.content.length, NONE)
  const examples = corpus.examples
    .filter((example) =>
      example.files.some((file) => importer.test(file.content)),
    )
    .sort((a, b) => size(a) - size(b))
    .slice(FIRST, EXAMPLES_SHOWN)
  if (examples.length)
    out.push(
      `examples importing it: ${examples.map((example) => example.name).join(", ")} (get-example)`,
    )
  return out
}

// "ui/controls/input" may mean the export key ./input: the group folder is not part of the key.
function resolveSub(pkg, sub) {
  const keys = Object.keys(pkg.exports)
  const bare = (key) => key.replace(/\.js$/, "")
  const want = sub === "" ? "." : `./${sub}`
  // The ./x.js key is the one a types pattern such as ./types/*.d.ts is attached to.
  const direct =
    keys.find((key) => key === `${want}.js`) ??
    keys.find((key) => key === want) ??
    keys.find((key) => bare(key) === bare(want))
  if (direct) return { key: direct }
  const last = want.split("/").pop()
  const lastOf = (key) => bare(key).split("/").pop()
  const aliasOf = (key) => ({
    key,
    note: `resolved ${pkg.npm}/${sub} to ${pkg.npm}${key.slice(NEXT)}`,
  })
  const loose = keys.filter(
    (key) =>
      key !== "." &&
      lastOf(key) === bare(last) &&
      (bare(key) === `./${bare(last)}` ||
        bare(want).endsWith(bare(key).slice(NEXT))),
  )
  if (loose.length === NEXT) return aliasOf(loose[FIRST])
  const tail = keys.filter((key) => key !== "." && lastOf(key) === bare(last))
  return tail.length === NEXT ? aliasOf(tail[FIRST]) : null
}

// ---- declarations ----

// Splits a .d.ts into top-level declarations; a leading comment block stays with its declaration.
function splitDecls(dts) {
  const lines = dts.split("\n")
  const starts = []
  let commentFrom = NOT_FOUND
  let inBlock = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (inBlock) {
      if (line.includes("*/")) inBlock = false
      continue
    }
    if (/^\/\/ ---- /.test(line)) {
      starts.push({ at: i, name: "" })
      commentFrom = NOT_FOUND
    } else if (/^\/\*/.test(line) || /^\/\//.test(line)) {
      if (commentFrom === NOT_FOUND) commentFrom = i
      if (/^\/\*/.test(line) && !line.includes("*/")) inBlock = true
    } else if (line.trim() === "") {
      if (commentFrom !== NOT_FOUND && /^\/\//.test(lines[commentFrom]))
        commentFrom = NOT_FOUND
    } else {
      const name = DECLARATION.exec(line)?.groups.name
      if (name !== undefined || /^(import|export)\b/.test(line)) {
        starts.push({
          at: commentFrom === NOT_FOUND ? i : commentFrom,
          name: name ?? "",
        })
        commentFrom = NOT_FOUND
      }
    }
  }
  const chunks = []
  const first = starts[FIRST]?.at ?? lines.length
  if (!starts.length || first > FIRST)
    chunks.push({ name: "", text: lines.slice(FIRST, first).join("\n").trim() })
  starts.forEach((start, position) => {
    const end = starts[position + NEXT]?.at ?? lines.length
    chunks.push({
      name: start.name,
      text: lines.slice(start.at, end).join("\n").trim(),
    })
  })
  return chunks.filter((chunk) => chunk.text)
}

function pickDecls(dts, names) {
  const named = splitDecls(dts).filter((chunk) => chunk.name)
  const byName = new Map()
  for (const chunk of named)
    byName.set(chunk.name, [...(byName.get(chunk.name) ?? []), chunk])
  const wanted = new Set()
  const missing = []
  for (const name of names) {
    const hit = byName.has(name)
      ? name
      : [...byName.keys()].find(
          (key) => key.toLowerCase() === name.toLowerCase(),
        )
    if (hit) wanted.add(hit)
    else missing.push(name)
  }
  // Pull in the local declarations they mention, transitively.
  const queue = [...wanted]
  while (queue.length) {
    const body = (byName.get(queue.shift()) ?? [])
      .map((chunk) => chunk.text)
      .join("\n")
    for (const id of new Set(body.match(/[A-Za-z_$][\w$]*/g) ?? [])) {
      if (byName.has(id) && !wanted.has(id)) {
        wanted.add(id)
        queue.push(id)
      }
    }
  }
  const text = named
    .filter((chunk) => wanted.has(chunk.name))
    .map((chunk) => chunk.text)
    .join("\n\n")
  return { text, missing, available: [...byName.keys()] }
}

function fitChunks(text, budget) {
  if (text.length <= budget) return { text, omitted: NONE }
  const parts = text.split(/\n\n(?=\S)/)
  const kept = []
  let used = NONE
  for (const part of parts) {
    if (used + part.length + SEPARATOR_LENGTH > budget) {
      if (!kept.length) kept.push(part.slice(FIRST, budget))
      break
    }
    kept.push(part)
    used += part.length + SEPARATOR_LENGTH
  }
  return { text: kept.join("\n\n"), omitted: parts.length - kept.length }
}
