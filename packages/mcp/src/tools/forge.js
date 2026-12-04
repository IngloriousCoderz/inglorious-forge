// The tools that read the repo: skills, docs, packages, starters and files.
import { MAX_CHARS, REPO, SITE, STARTERS } from "../config.js"
import { findPackage, loadCorpus } from "../corpus/load.js"
import { assertRepoPath, fetchRepoFile, githubBlobUrl } from "../net.js"
import { FIRST, NEXT, NONE } from "../numbers.js"

const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const SKILLS_DIR = "docs/forge/.well-known/agent-skills"
const MAX_LISTED_MATCHES = 15
const ENGINE_NOTE =
  "\n\nStorybook source is under docs/engine/. Call list-docs with site engine."
const UI_NOTE =
  "\n\nStorybook source is under packages/ui/. The catalog is https://inglorious.dev/ui/. Call list-docs with site ui."

export function listDocsText(site, kind = "pages") {
  const corpus = loadCorpus()
  const area = site?.trim().toLowerCase() || undefined
  if (area === "examples" || area === "stackblitz") {
    const roots = corpus.projects[area]
    return `${roots.length} ${area} projects\n${roots.join("\n")}`
  }
  const pages =
    kind === "stories" ? [] : corpus.docs.filter((doc) => isPage(doc, area))
  const stories =
    kind === "pages"
      ? []
      : corpus.stories.filter((path) => underSite(path, area))
  const lines = [
    ...pages.map(
      (doc) =>
        `${doc.path} | ${siteUrl(corpus, doc) ?? "-"} | ${githubBlobUrl(doc.path)}`,
    ),
    ...stories.map((path) => `${path} | - | ${githubBlobUrl(path)}`),
  ].sort()
  if (lines.length === NONE) {
    throw new Error(`No docs for site ${area ?? "(all)"} kind ${kind}`)
  }
  return `${lines.length} files\n${lines.join("\n")}`
}

export function listPackagesText() {
  const { packages } = loadCorpus()
  return `${packages.length} packages\n\n${packages.map(packageLine).join("\n\n")}`
}

export function listSkillsText() {
  const { skills } = loadCorpus()
  const lines = skills.map(
    ({ name, description }) =>
      `${name}\n${description}\n${SITE}/.well-known/agent-skills/${name}/SKILL.md`,
  )
  return `${skills.length} skills\n\n${lines.join("\n\n")}`
}

export function readDocText(ref) {
  const corpus = loadCorpus()
  const doc = resolveDoc(corpus, ref)
  const note = noteFor(doc.path)
  return block(
    doc.path,
    siteUrl(corpus, doc),
    githubBlobUrl(doc.path),
    `${capped(doc)}${note}`,
  )
}

export async function readFileText(path) {
  const clean = assertRepoPath(path)
  const corpus = loadCorpus()
  const doc = corpus.docs.find(
    (item) => item.path === clean && item.kind !== "example",
  )
  if (doc)
    return block(clean, siteUrl(corpus, doc), githubBlobUrl(clean), capped(doc))
  const known = knownFile(corpus, clean)
  const body = known ?? (await fetchRepoFile(clean))
  return block(clean, null, githubBlobUrl(clean), cap(clean, body))
}

export function readPackageText(name) {
  const needle = name
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/^packages\//, "")
  const corpus = loadCorpus()
  const pkg = findPackage(corpus, needle)
  if (!pkg) throw new Error(`Unknown package ${name}`)
  const readme = corpus.docs.find(
    (doc) => doc.path === `packages/${pkg.name}/README.md`,
  )
  return `${packageLine(pkg)}\n\n${readme?.content || "(no README)"}`
}

export function readSkillText(name) {
  const { key, body } = findSkill(name)
  const repo = `${SKILLS_DIR}/${key}/SKILL.md`
  return block(
    repo,
    `${SITE}/.well-known/agent-skills/${key}/SKILL.md`,
    githubBlobUrl(repo),
    body,
  )
}

/** The bare markdown of a skill, for MCP resources and prompts. */
export function skillMarkdown(name) {
  return findSkill(name).body
}

export function listSkillSummaries() {
  return loadCorpus().skills.map(({ name, description }) => ({
    name,
    description,
  }))
}

/** Paths of the doc pages and package READMEs: what list-docs shows by default. */
export function listDocPaths() {
  return loadCorpus()
    .docs.filter((doc) => isPage(doc))
    .map((doc) => doc.path)
    .sort()
}

/** The markdown of one doc page held by the corpus; never reaches the network. */
export function docMarkdown(path) {
  const doc = loadCorpus().docs.find(
    (item) => item.path === path && isPage(item),
  )
  if (!doc) throw new Error(`No doc ${path}`)
  return doc.content
}

export function scaffoldText(id) {
  const starter = STARTERS[id]
  const files = loadCorpus().starters[id]
  if (!starter || !files?.length) throw new Error(`No starter files for ${id}`)
  const page = `https://stackblitz.com/github/${REPO}/tree/main/stackblitz/${id}?file=${starter.file}`
  const parts = files.map(
    ({ path, content }) => `===== ${path} =====\n${cap(path, content)}`,
  )
  return [
    `starter: ${id}`,
    `command: ${starter.command}`,
    `browser: ${starter.open}`,
    `stackblitz: ${page}`,
    "This is the browser demo. create-app and create-game write a different project. Call read-skill create-app or create-game for flags.",
    "",
    ...parts,
  ].join("\n")
}

function findSkill(name) {
  const key = name.trim().toLowerCase()
  if (!SKILL_NAME.test(key)) throw new Error(`Rejected skill name ${name}`)
  const skill = loadCorpus().skills.find((item) => item.name === key)
  if (!skill) throw new Error(`Unknown skill ${key}. Call list-skills.`)
  const body = skill.files["SKILL.md"]
  if (!body) throw new Error(`Skill ${key} has no SKILL.md`)
  return { key, body }
}

function block(path, site, github, body) {
  return `repo: ${path}\nsite: ${site ?? "-"}\ngithub: ${github}\n\n${body}`
}

function cap(path, body) {
  if (body.length <= MAX_CHARS) return body
  return `${body.slice(FIRST, MAX_CHARS)}\n\n[truncated ${body.length} characters at ${MAX_CHARS}. Path: ${path}]`
}

function capped(doc) {
  return cap(doc.path, doc.content)
}

function noteFor(path) {
  if (path === "packages/engine/README.md") return ENGINE_NOTE
  return path === "packages/ui/README.md" ? UI_NOTE : ""
}

function siteUrl(corpus, doc) {
  if (doc.kind === "readme")
    return findPackage(corpus, doc.package)?.docsUrl ?? null
  return doc.kind === "example" ? null : doc.url
}

function isPage(doc, area) {
  const isDoc = doc.kind === "doc" || doc.kind === "readme"
  return isDoc && (!area || doc.package.toLowerCase() === area)
}

function underSite(path, area) {
  if (!area) return true
  if (area === "ui") return path.startsWith("packages/ui/")
  if (area === "engine")
    return (
      path.startsWith("docs/engine/") || path.startsWith("packages/engine/")
    )
  return (
    path.startsWith(`docs/${area}/`) || path.startsWith(`packages/${area}/`)
  )
}

function packageLine(pkg) {
  const keys = [...Object.keys(pkg.exports), ...pkg.assets]
  return `${pkg.npm} | ${pkg.name} | ${pkg.version} | ${pkg.license}\n${pkg.description}\nhomepage: ${pkg.homepage || "-"}\nbin: ${pkg.bins.join(", ") || "-"}\nexports: ${keys.join(", ") || "-"}`
}

// A repo file the corpus holds in a nested form: an example's file or a starter's.
function knownFile(corpus, path) {
  for (const example of corpus.examples) {
    if (!path.startsWith(`${example.path}/`)) continue
    const file = example.files.find(
      (item) => `${example.path}/${item.path}` === path,
    )
    if (file) return file.content
  }
  for (const [id, files] of Object.entries(corpus.starters)) {
    const file = files.find((item) => `stackblitz/${id}/${item.path}` === path)
    if (file) return file.content
  }
  return null
}

// ---- refs ----

function resolveDoc(corpus, ref) {
  const hint = hintFromInput(ref)
  if (hint.exact) {
    const doc = corpus.docs.find((item) => item.path === hint.exact)
    if (!doc)
      throw new Error(
        `No doc ${hint.exact}. Try read-file for other repo paths.`,
      )
    return doc
  }
  const rel = hint.rel
  if (rel.split("/").some((part) => part === "." || part === "..")) {
    throw new Error(`Rejected path ${ref}`)
  }
  const stem = rel.replace(/\.(md|mdx|html)$/i, "")
  const found = lookups(stem)
    .map((find) => find(corpus.docs))
    .find(Boolean)
  if (found) return found
  return byBasename(corpus, stem, ref)
}

function lookups(stem) {
  const docsPage = /^(?<site>[^/]+)(?:\/(?<rest>.+))?$/.exec(stem)
  const { site, rest } = docsPage?.groups ?? {}
  const pagePath = (extra) => `docs/${site}/docs/${extra}.md`
  return [
    (docs) =>
      docs.find((doc) => doc.path === stem || doc.path === `${stem}.md`),
    (docs) =>
      docs.find(
        (doc) => doc.kind === "doc" && doc.path === pagePath(rest ?? "index"),
      ),
    (docs) =>
      docs.find(
        (doc) => doc.kind === "doc" && doc.path === pagePath(`${rest}/index`),
      ),
    (docs) => docs.find((doc) => doc.path === `docs/${stem}.md`),
    (docs) => docs.find((doc) => doc.path === `packages/${stem}/README.md`),
    (docs) =>
      docs.find(
        (doc) =>
          doc.kind === "skill" && doc.path === `${SKILLS_DIR}/${stem}/SKILL.md`,
      ),
  ]
}

function byBasename(corpus, stem, ref) {
  const base = stem.split("/").pop()
  const hits = corpus.docs
    .filter((doc) => doc.kind !== "example" && doc.path.endsWith(`/${base}.md`))
    .map((doc) => doc.path)
    .sort()
  if (hits.length === NEXT)
    return corpus.docs.find((doc) => doc.path === hits[FIRST])
  if (hits.length === NONE)
    throw new Error(`No doc for ${ref}. Call list-docs or search.`)
  const listed = hits
    .slice(FIRST, MAX_LISTED_MATCHES)
    .map((path) => `- ${path}`)
    .join("\n")
  throw new Error(
    `Ref matches ${hits.length} docs. Pass one full path.\n${listed}`,
  )
}

function hintFromInput(input) {
  const text = input.trim()
  if (!text) throw new Error("Empty ref")
  if (!/^https?:\/\//i.test(text))
    return { rel: trimSlashes(text.replace(/\\/g, "/")) }
  const url = new URL(text)
  const host = url.hostname.toLowerCase()
  const path = decodeURIComponent(url.pathname)
  if (host === "inglorious.dev" || host === "www.inglorious.dev") {
    if (path.startsWith("/.well-known/")) return { exact: `docs/forge${path}` }
    return { rel: trimSlashes(path) }
  }
  const prefixes = {
    "github.com": `/${REPO}/blob/main/`,
    "raw.githubusercontent.com": `/${REPO}/main/`,
  }
  const prefix = prefixes[host]
  if (!prefix)
    throw new Error("Only inglorious.dev and the Forge GitHub repo are allowed")
  if (!path.startsWith(prefix)) throw new Error(`URL is outside ${REPO}`)
  return { exact: path.slice(prefix.length) }
}

function trimSlashes(text) {
  return text.replace(/^\/+|\/+$/g, "")
}
