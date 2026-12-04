import { findPackage, loadCorpus } from "../corpus/load.js"
import { FIRST, NEXT, NONE } from "../numbers.js"
import { escapeRegExp, levenshtein, scoped } from "../text.js"

const SCOPE = "@inglorious/"
const SPEC = String.raw`["'](@inglorious\/[^"']+)["']`
const MIN_SUGGESTION_DISTANCE = 3
const SUGGESTIONS = 3
const HALF = 2
const NEAREST_SUBPATHS = 5
const EXAMPLE_FILES = 3
const SHOWN_EXPORTS = 12
const SHOWN_MODULE_EXPORTS = 15
const ENGINE_PREFERRED =
  /^\.\/(core\/engine|behaviors\/(game|fps)|collision\/detection|behaviors\/input\/controls)\.js$/

export function validateImportsText(code, filename) {
  const corpus = loadCorpus()
  const refs = extract(code)
  const head = `validate-imports${filename ? ` for ${filename}` : ""}`
  if (refs.length === NONE)
    return `${head}\nNo @inglorious imports or require calls found.`
  const tally = { ok: NONE, bad: NONE, warn: NONE }
  const out = [head]
  for (const ref of refs) out.push(...checkRef(corpus, ref, tally))
  const fix = tally.bad ? " Fix the errors above." : ""
  out.push(
    "",
    `Summary: ${tally.ok} ok, ${tally.bad} error(s), ${tally.warn} unverifiable.${fix} Call search (for example search "<name>" with package filter) to find the correct API.`,
  )
  return out.join("\n")
}

function checkRef(corpus, ref, tally) {
  const { pkg: pkgName, sub } = splitSpec(ref.spec)
  const where = `line ${ref.line}`
  const pkg = findPackage(corpus, pkgName)
  const fail = (line) => {
    tally.bad++
    return [line]
  }
  if (!pkg) {
    const near = closest(
      pkgName,
      corpus.packages.map((item) => item.name),
    )
    const hint = near.length
      ? ` Did you mean ${near.map(scoped).join(", ")}?`
      : ""
    return fail(
      `❌ ${ref.spec} (${where}): unknown package.${hint} Known: ${corpus.packages.map((item) => item.name).join(", ")}`,
    )
  }
  if (pkg.cli) {
    const cli = scoped(pkg.name.replace(/^create-/, ""))
    return fail(
      `❌ ${ref.spec} (${where}): ${pkg.npm} is a CLI (run \`pnpm create ${cli}\`), not an importable module`,
    )
  }
  if (isAsset(pkg, sub)) {
    tally.ok++
    return [
      `✅ ${label(pkg, sub)} (${where}): asset subpath (css/json/image) resolves`,
    ]
  }
  const subKey = Object.keys(pkg.exports).find(
    (key) => key === sub || key.replace(/\.js$/, "") === sub,
  )
  if (!subKey) return checkMissingSubpath(pkg, sub, ref, where, tally)
  return checkNames(corpus, pkg, subKey, ref, where, tally)
}

function checkMissingSubpath(pkg, sub, ref, where, tally) {
  const keys = Object.keys(pkg.exports)
  const patterns = (pkg.wildcards ?? []).map(
    (wildcard) =>
      `${pkg.npm}${wildcard.replace(/^\./, "").replace(/\*(\.js)?$/, "<path under src>$1")}`,
  )
  if (sub === "." && pkg.noRootEntry) {
    tally.bad++
    const common = keys
      .filter((key) => key.endsWith(".js"))
      .sort(
        (x, y) =>
          Number(ENGINE_PREFERRED.test(y)) - Number(ENGINE_PREFERRED.test(x)),
      )
      .slice(FIRST, NEAREST_SUBPATHS)
      .map((key) => label(pkg, key))
    const first = keys.includes("./core/engine.js")
      ? "/core/engine.js"
      : (common[FIRST]?.slice(pkg.npm.length) ?? "/<path>")
    const examples = common.length ? `. Examples: ${common.join(", ")}` : ""
    const pattern = patterns.length
      ? `. Valid pattern: ${patterns.join(" or ")}`
      : ""
    return [
      `❌ ${ref.spec} (${where}): ${pkg.npm} has no root entry; import from a subpath like ${pkg.npm}${first}${examples}${pattern}`,
    ]
  }
  if (!keys.length) {
    tally.warn++
    return [
      `⚠️ ${ref.spec} (${where}): no export data for ${pkg.npm}, cannot verify.`,
    ]
  }
  tally.bad++
  const wanted = sub.toLowerCase()
  const ranked = keys
    .map((key) => ({
      valid: label(pkg, key),
      distance: levenshtein(wanted, key.toLowerCase()),
    }))
    .sort((a, b) => a.distance - b.distance)
    .map((item) => item.valid)
  const nearest = ranked.slice(FIRST, NEAREST_SUBPATHS)
  const more = ranked.length - nearest.length
  const prefixes = (pkg.wildcards ?? []).map(
    (wildcard) => pkg.npm + wildcard.replace(/^\./, "").replace(/\*.*$/, ""),
  )
  const examples = ranked
    .filter(
      (valid) =>
        !nearest.includes(valid) &&
        valid.endsWith(".js") &&
        prefixes.some((prefix) => valid.startsWith(prefix)),
    )
    .slice(FIRST, EXAMPLE_FILES)
  const parts = [
    `Valid subpaths: ${nearest.join(", ")}${more > NONE ? `, ${more} more` : ""}`,
  ]
  if (patterns.length) {
    const existing = examples.length
      ? `. Existing files, e.g.: ${examples.join(", ")}`
      : ""
    parts.push(`Valid pattern: ${patterns.join(" or ")}${existing}`)
  }
  return [
    `❌ ${ref.spec} (${where}): unknown subpath "${sub}". ${parts.join(". ")}`,
  ]
}

function checkNames(corpus, pkg, subKey, ref, where, tally) {
  const have = pkg.exports[subKey] ?? []
  const haveTypes = pkg.typeExports?.[subKey] ?? []
  const spec = label(pkg, subKey)
  const partial = pkg.unknownSubpaths.includes(subKey)
  const named = ref.names.filter((name) => name !== "default")
  const wantsDefault = ref.names.includes("default")
  if (
    wantsDefault &&
    !have.includes("default") &&
    have.length &&
    !partial &&
    !haveTypes.includes("default")
  ) {
    tally.bad++
    return [
      `❌ ${spec} (${where}): no default export. Use named imports: ${have.slice(FIRST, SHOWN_EXPORTS).join(", ")}`,
    ]
  }
  if (!named.length) {
    tally.ok++
    const kind = ref.kind === "namespace" ? "namespace import" : "module"
    const shown = have.slice(FIRST, SHOWN_MODULE_EXPORTS).join(", ")
    const exports = have.length
      ? `. Exports: ${shown}${have.length > SHOWN_MODULE_EXPORTS ? ", ..." : ""}`
      : ""
    return [`✅ ${spec} (${where}): ${kind} resolves${exports}`]
  }
  return named.map((name) => {
    if (have.includes(name)) {
      tally.ok++
      return `✅ ${name} from ${spec} (${where})`
    }
    if (haveTypes.includes(name)) {
      tally.ok++
      return `✅ ${name} from ${spec} (${where}) (type)`
    }
    if (partial) {
      tally.warn++
      return `⚠️ ${name} from ${spec} (${where}): not found in parsed exports (may exist); export data for this entry is incomplete.`
    }
    tally.bad++
    return `❌ ${name} from ${spec} (${where}): unknown export. ${hintsFor(corpus, pkg, subKey, name, have, spec)}`
  })
}

function hintsFor(corpus, pkg, subKey, name, have, spec) {
  const near = closest(name, have)
  const elsewhere = Object.entries(pkg.exports)
    .filter(([key, names]) => key !== subKey && names.includes(name))
    .map(([key]) => label(pkg, key))
  const other = corpus.packages
    .filter(
      (item) =>
        item.name !== pkg.name &&
        Object.values(item.exports).some((names) => names.includes(name)),
    )
    .map((item) => item.npm)
  const hints = [
    near.length ? `Closest: ${near.join(", ")}.` : "",
    elsewhere.length ? `Exported by ${elsewhere.join(", ")}.` : "",
    other.length
      ? `Also exported by ${other.slice(FIRST, SUGGESTIONS).join(", ")}.`
      : "",
  ].filter(Boolean)
  return (
    hints.join(" ") ||
    `${spec} exports: ${have.slice(FIRST, SHOWN_MODULE_EXPORTS).join(", ")}`
  )
}

function isAsset(pkg, sub) {
  return (pkg.assets ?? []).some((asset) => {
    if (!asset.includes("*")) return asset === sub
    const pattern = asset.split("*").map(escapeRegExp).join(".+")
    return new RegExp(`^${pattern}$`).test(sub)
  })
}

function closest(name, candidates) {
  const lower = name.toLowerCase()
  const limit = Math.max(
    MIN_SUGGESTION_DISTANCE,
    Math.floor(name.length / HALF),
  )
  return candidates
    .map((candidate) => ({
      candidate,
      distance: levenshtein(lower, candidate.toLowerCase()),
    }))
    .filter((item) => item.distance <= limit)
    .sort((a, b) => a.distance - b.distance)
    .slice(FIRST, SUGGESTIONS)
    .map((item) => item.candidate)
}

function label(pkg, sub) {
  return pkg.npm + (sub === "." ? "" : sub.slice(NEXT))
}

function splitSpec(spec) {
  const parts = spec.slice(SCOPE.length).split("/")
  return {
    pkg: parts[FIRST] ?? "",
    sub: parts.length > NEXT ? `./${parts.slice(NEXT).join("/")}` : ".",
  }
}

// ---- reading imports out of code ----

function extract(code) {
  const refs = []
  const lineOf = (index) => code.slice(FIRST, index).split("\n").length
  const statements = new RegExp(
    String.raw`\b(import|export)\s+(?:type\s+)?([^;"'\`]*?)\s*from\s*${SPEC}`,
    "g",
  )
  for (const match of code.matchAll(statements)) {
    const [, , rawClause, spec] = match
    const clause = rawClause.trim()
    refs.push({
      spec,
      names: namesFromClause(clause),
      kind: /\*\s*as/.test(clause) ? "namespace" : "named",
      line: lineOf(match.index),
    })
  }
  for (const match of code.matchAll(
    new RegExp(String.raw`\bimport\s*${SPEC}`, "g"),
  )) {
    refs.push({
      spec: match[NEXT],
      names: [],
      kind: "side-effect",
      line: lineOf(match.index),
    })
  }
  const calls = new RegExp(
    String.raw`(?:(?:const|let|var)\s+(\{[^}]*\}|[\w$]+)\s*=\s*)?(?:await\s+)?(require|import)\s*\(\s*${SPEC}\s*\)`,
    "g",
  )
  for (const match of code.matchAll(calls)) {
    const [, target, callee, spec] = match
    refs.push({
      spec,
      names: target?.startsWith("{") ? namesFromClause(target) : [],
      kind: callee === "require" ? "require" : "dynamic import",
      line: lineOf(match.index),
    })
  }
  return refs
}

function namesFromClause(clause) {
  const names = []
  const braces = /\{([\s\S]*?)\}/.exec(clause)
  for (const part of braces?.[NEXT].split(",") ?? []) {
    const text = part.trim().replace(/^type\s+/, "")
    const match =
      /^([\w$]+)(?:\s+as\s+[\w$]+)?$/.exec(text) ?? /^([\w$]+)\s*:/.exec(text) // `a: alias` in require destructuring
    if (match) names.push(match[NEXT])
  }
  const rest = clause
    .replace(/\{[\s\S]*?\}/, "")
    .replace(/\*\s*as\s+[\w$]+/, "")
  const hasDefault =
    /^\s*[\w$]+\s*(,|$)/.test(rest) &&
    !/^\s*type\s*$/.test(rest.split(",")[FIRST] ?? "")
  if (hasDefault) names.push("default")
  return names
}
