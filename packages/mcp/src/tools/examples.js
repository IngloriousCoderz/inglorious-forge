import { findExample, loadCorpus } from "../corpus/load.js"
import { FIRST, NONE } from "../numbers.js"
import { bareName, levenshtein, scoped } from "../text.js"

const MAX_EXAMPLE_TEXT = 40_000
const MIN_SUMMARY_LENGTH = 15
const MAX_SUMMARY_LENGTH = 160
const CLOSEST_COUNT = 5

export function getExampleText(name) {
  const corpus = loadCorpus()
  const example = findExample(corpus, name)
  if (!example) {
    const query = name.toLowerCase().replace(/^.*\//, "")
    const near = corpus.examples
      .map((item) => ({
        name: item.name,
        distance: levenshtein(query, item.name.toLowerCase()),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(FIRST, CLOSEST_COUNT)
      .map((item) => item.name)
    throw new Error(
      `No example named "${name}". Closest: ${near.join(", ")}. Call list-examples for all names.`,
    )
  }
  const head = [
    `# Example: ${example.name} [${example.category}]`,
    `url: ${example.url}`,
    `packages: ${example.packages.map(scoped).join(", ") || "(none)"}`,
    "",
    "## File tree",
    ...example.files.map((file) => `- ${file.path}`),
  ].join("\n")
  const sections = []
  let used = head.length
  let skipped = NONE
  for (const [title, body] of sectionsOf(example)) {
    const block = `\n\n## ${title}\n${body}`
    if (used + block.length > MAX_EXAMPLE_TEXT) {
      skipped++
      continue
    }
    sections.push(block)
    used += block.length
  }
  if (skipped > NONE) {
    sections.push(
      `\n\n(${skipped} file(s) omitted to stay under 40 KB. Use read-file with ${example.path}/<file>.)`,
    )
  }
  return head + sections.join("")
}

export function listExamplesText(pkg) {
  const corpus = loadCorpus()
  const wanted = pkg ? bareName(pkg).toLowerCase() : ""
  const list = corpus.examples.filter(
    (example) =>
      !wanted || example.packages.some((name) => name.toLowerCase() === wanted),
  )
  if (list.length === NONE) {
    const known = [
      ...new Set(corpus.examples.flatMap((example) => example.packages)),
    ].sort()
    return `No examples use ${pkg}. Known packages in examples: ${known.join(", ")}.`
  }
  const lines = list
    .toSorted(
      (a, b) =>
        a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
    )
    .map(
      (example) =>
        `- ${example.name} [${example.category}] uses ${example.packages.map(scoped).join(", ") || "(none)"}\n  ${summary(example)}\n  ${example.url}`,
    )
  const filter = wanted ? ` using @inglorious/${wanted}` : ""
  return `${list.length} example(s)${filter}. Call get-example with a name.\n\n${lines.join("\n")}`
}

// README first, then package.json, then the sources before everything else.
function sectionsOf(example) {
  const sections = []
  if (example.readme) sections.push(["README.md", example.readme.trim()])
  const manifest = example.files.find((file) => file.path === "package.json")
  if (manifest) sections.push(["package.json", manifest.content.trim()])
  const rest = example.files
    .filter(
      (file) =>
        !/^(README\.md|package\.json|CHANGELOG|LICENSE)/.test(file.path),
    )
    .sort(
      (a, b) =>
        Number(!a.path.startsWith("src/")) - Number(!b.path.startsWith("src/")),
    )
  for (const file of rest) sections.push([file.path, file.content.trim()])
  return sections
}

function summary(example) {
  const paragraph = example.readme
    .replace(/^---[\s\S]*?---\s*/, "")
    .replace(/^#.*$/gm, "")
    .replace(/^\s*[![<].*$/gm, "")
    .split(/\r?\n\s*\r?\n/)
    .map((text) => text.replace(/\s+/g, " ").trim())
    .find((text) => text.length > MIN_SUMMARY_LENGTH)
  const fallback = `Example using ${example.packages.map(scoped).join(", ")}`
  return (paragraph ?? fallback).slice(FIRST, MAX_SUMMARY_LENGTH)
}
