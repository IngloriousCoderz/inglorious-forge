import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { bareName } from "../text.js"

export const CORPUS_PATH = fileURLToPath(
  new URL("../../data/corpus.json", import.meta.url),
)

let corpus

/** The corpus built by `pnpm build:corpus`; it ships in the npm tarball. */
export function loadCorpus() {
  if (corpus) return corpus
  try {
    corpus = JSON.parse(readFileSync(CORPUS_PATH, "utf8"))
  } catch (error) {
    throw new Error(
      `The corpus (data/corpus.json) is missing or unreadable: ${error.message}. Run \`pnpm --filter @inglorious/mcp build:corpus\` in the monorepo.`,
      { cause: error },
    )
  }
  return corpus
}

export function findPackage(corpus, ref) {
  const key = bareName(ref).toLowerCase()
  return corpus.packages.find(
    (pkg) =>
      pkg.name.toLowerCase() === key ||
      pkg.npm.toLowerCase() === ref.trim().toLowerCase(),
  )
}

export function findExample(corpus, ref) {
  const key = ref
    .trim()
    .toLowerCase()
    .replace(/^examples\//, "")
  return corpus.examples.find(
    (example) =>
      example.name.toLowerCase() === key ||
      `${example.category}/${example.name}`.toLowerCase() === key,
  )
}
