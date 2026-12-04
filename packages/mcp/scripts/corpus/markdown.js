import { FIRST } from "../../src/numbers.js"

const FRONTMATTER = /^---\r?\n(?<yaml>[\s\S]*?)\r?\n---\r?\n?/
const MIN_PARAGRAPH = 20
const MAX_DESCRIPTION = 300

export function firstHeading(markdown) {
  return /^#\s+(?<title>.+)$/m.exec(markdown)?.groups.title.trim()
}

export function firstParagraph(markdown) {
  const body = splitFrontmatter(markdown)
    .body.replace(/^#.*$/gm, "")
    .replace(/^\s*[![<].*$/gm, "")
  const paragraph = body
    .split(/\r?\n\s*\r?\n/)
    .map((text) => text.trim())
    .find((text) => text.length > MIN_PARAGRAPH)
  return (paragraph ?? "").slice(FIRST, MAX_DESCRIPTION)
}

export function splitFrontmatter(markdown) {
  const match = FRONTMATTER.exec(markdown)
  if (!match) return { meta: {}, body: markdown }
  const meta = {}
  for (const line of match.groups.yaml.split(/\r?\n/)) {
    const pair = /^(?<key>\w[\w-]*):\s*(?<value>.*)$/.exec(line)
    if (pair)
      meta[pair.groups.key] = pair.groups.value.replace(/^["']|["']$/g, "")
  }
  return { meta, body: markdown.slice(match[FIRST].length) }
}
