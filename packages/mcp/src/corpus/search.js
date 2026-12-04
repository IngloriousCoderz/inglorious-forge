import MiniSearch from "minisearch"

import { FIRST, NEXT, NONE, NOT_FOUND } from "../numbers.js"
import { bareName } from "../text.js"
import { loadCorpus } from "./load.js"

const KIND_BOOST = { doc: 1.2, skill: 1.3, readme: 1, example: 0.7 }
const SCOPE_KINDS = {
  all: ["doc", "skill", "readme", "example"],
  skills: ["skill"],
  docs: ["doc", "readme"],
  examples: ["example"],
}
const EXPORTER_BOOST = 2
const API_PAGE_BOOST = 2
const TITLE_MATCH_BOOST = 1.25
const MIN_TERM_LENGTH = 2
const SNIPPET_LEAD = 100
const SNIPPET_LENGTH = 320
const SCORE_DIGITS = 1
const DATE_LENGTH = 10
const COMMIT_LENGTH = 7
const SEPARATORS = /[\s\-_.,;:!?/\\()[\]{}<>"'`|=+*&^%$#@~]+/
const API_PAGE = /(^|\/)(api|reference)(\/|\.|$)/i

let index
const byId = new Map()

/** Hits for a query as text, best first. */
export function searchCorpus(query, scope, limit, pkg) {
  const corpus = loadCorpus()
  const wanted = pkg ? bareName(pkg).toLowerCase() : ""
  const kinds = SCOPE_KINDS[scope] ?? SCOPE_KINDS.all
  const terms = query.split(/[\s,]+/).filter(Boolean)
  const exporters = exporterPackages(corpus, terms)
  const lowTerms = terms.map((term) => term.toLowerCase())
  const hits = getIndex(corpus)
    .search(query, {
      filter: (result) =>
        kinds.includes(result.kind) &&
        (!wanted || byId.get(result.id).package.toLowerCase() === wanted),
      boostDocument: (id, _term, stored) => {
        const doc = byId.get(id)
        return boostOf(doc, stored.kind, exporters, lowTerms)
      },
    })
    .slice(FIRST, limit)
  const head = `Offline index, built ${corpus.builtAt.slice(FIRST, DATE_LENGTH)} from commit ${corpus.commit.slice(FIRST, COMMIT_LENGTH)}.`
  if (hits.length === NONE) {
    const where = `scope ${scope}${wanted ? `, package ${wanted}` : ""}`
    return `${head}\nNo hits for "${query}" (${where}). Try another word, a symbol name, or list-docs.`
  }
  const lines = hits.map((hit, position) => describeHit(hit, position))
  return `${head}\n${hits.length} hit(s) for "${query}". Use read-doc, read-skill, or get-example to open one.\n\n${lines.join("\n\n")}`
}

/** The best matching doc or README page of one package for a query. */
export function bestDoc(query, pkg) {
  const corpus = loadCorpus()
  const [hit] = getIndex(corpus).search(query, {
    filter: (result) =>
      ["doc", "readme"].includes(result.kind) &&
      byId.get(result.id).package.toLowerCase() === pkg.toLowerCase(),
  })
  return hit ? byId.get(hit.id) : undefined
}

function describeHit(hit, position) {
  const doc = byId.get(hit.id)
  return [
    `${position + NEXT}. [${doc.kind}] ${doc.title} (${doc.package}) score ${hit.score.toFixed(SCORE_DIGITS)}`,
    `   path: ${doc.path}`,
    `   url: ${doc.url}`,
    `   ${snippet(doc.content, hit.queryTerms)}`,
  ].join("\n")
}

function boostOf(doc, kind, exporters, lowTerms) {
  let boost = KIND_BOOST[kind] ?? NEXT
  if (kind !== "example" && exporters.has(doc.package)) {
    boost *= EXPORTER_BOOST
    if (kind === "doc" && API_PAGE.test(doc.path)) boost *= API_PAGE_BOOST
  }
  if (kind === "doc" || kind === "readme") {
    const haystack = `${doc.title} ${doc.path}`.toLowerCase()
    if (
      lowTerms.some(
        (term) => term.length > MIN_TERM_LENGTH && haystack.includes(term),
      )
    ) {
      boost *= TITLE_MATCH_BOOST
    }
  }
  return boost
}

function getIndex(corpus) {
  if (index) return index
  index = new MiniSearch({
    fields: ["title", "description", "path", "content"],
    storeFields: ["kind"],
    tokenize,
    searchOptions: {
      boost: { title: 4, description: 2, path: 2, content: 1 },
      prefix: true,
      fuzzy: 0.15,
    },
  })
  index.addAll(corpus.docs)
  for (const doc of corpus.docs) byId.set(doc.id, doc)
  return index
}

function tokenize(text) {
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(SEPARATORS)
    .filter(Boolean)
}

function snippet(content, terms) {
  const lower = content.toLowerCase()
  let at = NOT_FOUND
  for (const term of terms) {
    const found = lower.indexOf(term.toLowerCase())
    if (found !== NOT_FOUND && (at === NOT_FOUND || found < at)) at = found
  }
  const start = Math.max(FIRST, at === NOT_FOUND ? FIRST : at - SNIPPET_LEAD)
  const text = content
    .slice(start, start + SNIPPET_LENGTH)
    .replace(/\s+/g, " ")
    .trim()
  const before = start > FIRST ? "..." : ""
  const after = start + SNIPPET_LENGTH < content.length ? "..." : ""
  return `${before}${text}${after}`
}

// Packages whose exports include a query term: exact case first, then any case.
function exporterPackages(corpus, terms) {
  const found = new Set()
  for (const exact of [true, false]) {
    for (const term of terms) {
      for (const pkg of corpus.packages) {
        const names = Object.values(pkg.exports).flat()
        const matches = names.some((name) =>
          exact ? name === term : name.toLowerCase() === term.toLowerCase(),
        )
        if (matches) found.add(pkg.name)
      }
    }
    if (found.size > NONE) break
  }
  return found
}
