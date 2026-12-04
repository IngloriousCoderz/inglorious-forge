// Builds data/corpus.json from this checkout of the monorepo: the docs sites, the agent skills,
// every package (README, exports, API text) and the examples. The MCP server searches and
// serves that file, so it works offline. Run by `prepack` and `pretest`.
//
//   node scripts/build-corpus.js [repo-root]
import { execFileSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

import { BRANCH, REPO, SITE, STARTERS } from "../src/config.js"
import { FIRST, NEXT, NONE } from "../src/numbers.js"
import {
  firstHeading,
  firstParagraph,
  splitFrontmatter,
} from "./corpus/markdown.js"
import { packageExports } from "./corpus/package-exports.js"
import { openRepo } from "./corpus/repo.js"

const HERE = dirname(fileURLToPath(import.meta.url))
const DEFAULT_ROOT = resolve(HERE, "../../..")
const OUTPUT = join(HERE, "../data/corpus.json")
const SKILLS_DIR = "docs/forge/.well-known/agent-skills"
const EXAMPLE_TEXT = /\.(m?[jt]sx?|ijs|its|vue|css|html|json|md)$/
const EXAMPLE_SKIP =
  /(^|\/)(node_modules|dist|public|assets|\.vscode)\/|package-lock|pnpm-lock|\.d\.ts$|tsconfig/
const STARTER_TEXT =
  /\.(md|mdx|m?[jt]sx?|ijs|its|vue|json|html|css|txt|toml|ya?ml)$|(^|\/)(README|LICENSE|\.gitignore)$/
const STARTER_SKIP = /^(\.agents|\.claude|\.bolt)\/|\/node_modules\//
const MAX_EXAMPLE_FILE_CHARS = 20_000
const MAX_EXAMPLE_CHARS = 60_000
const SECOND_PART_END = 3 // examples/<category>/<name>
const RANK_README = 0
const RANK_MANIFEST = 1
const RANK_SOURCE = 2
const RANK_OTHER = 3

const [, script, repoRoot] = process.argv
if (script === fileURLToPath(import.meta.url)) {
  const root = resolve(repoRoot ?? DEFAULT_ROOT)
  const corpus = buildCorpus(openRepo(root))
  mkdirSync(dirname(OUTPUT), { recursive: true })
  writeFileSync(OUTPUT, JSON.stringify(corpus))
  console.error(
    `corpus: ${corpus.docs.length} docs, ${corpus.packages.length} packages, ${corpus.examples.length} examples, ${corpus.skills.length} skills`,
  )
}

export function buildCorpus(repo) {
  const skills = readSkills(repo)
  const packages = readPackages(repo, skills)
  const examples = readExamples(repo)
  const docs = [
    ...readDocs(repo),
    ...skillDocs(skills),
    ...readmeDocs(repo, packages),
    ...exampleDocs(examples),
  ].sort((a, b) => a.id.localeCompare(b.id))
  return {
    builtAt: new Date().toISOString(),
    commit: commitOf(repo.root),
    docs,
    examples,
    packages,
    skills: skills.map(({ name, description, files }) => ({
      name,
      description,
      files,
    })),
    stories: repo.paths.filter(isStory),
    projects: {
      examples: projectRoots(repo, "examples"),
      stackblitz: projectRoots(repo, "stackblitz"),
    },
    starters: Object.fromEntries(
      Object.keys(STARTERS).map((id) => [id, readStarter(repo, id)]),
    ),
  }
}

function blobUrl(path) {
  return `https://github.com/${REPO}/blob/${BRANCH}/${path}`
}

function treeUrl(path) {
  return `https://github.com/${REPO}/tree/${BRANCH}/${path}`
}

function commitOf(root) {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
    }).trim()
  } catch {
    return "local"
  }
}

function isStory(path) {
  const inStorybook =
    path.startsWith("docs/engine/") || path.startsWith("packages/ui/")
  return inStorybook && path.includes(".stories.")
}

function projectRoots(repo, prefix) {
  const roots = new Set()
  for (const path of repo.paths) {
    if (!path.startsWith(`${prefix}/`)) continue
    if (path.endsWith("/package.json") || path.endsWith("/README.md")) {
      roots.add(path.slice(FIRST, path.lastIndexOf("/")))
    }
  }
  return [...roots].sort()
}

// ---- docs ----

function readDocs(repo) {
  const docs = []
  const pages = repo.paths.filter(
    (path) =>
      /^docs\/[^/]+\/docs\/.+\.md$/.test(path) &&
      !path.includes("/.vitepress/"),
  )
  for (const path of [...pages, "docs/philosophy.md"]) {
    const { meta, body } = splitFrontmatter(repo.read(path))
    const site = path === "docs/philosophy.md" ? "forge" : path.split("/")[NEXT]
    docs.push({
      id: path,
      kind: "doc",
      package: site,
      title: meta.title || firstHeading(body) || path,
      description: meta.description || firstParagraph(body),
      path,
      url: docUrl(repo, path),
      content: body.trim(),
    })
  }
  return docs
}

function docUrl(repo, path) {
  const page = /^docs\/(?<site>[^/]+)\/docs\/(?<rest>.+)\.md$/.exec(path)
  if (!page) return blobUrl(path)
  const { site, rest } = page.groups
  const config = `docs/${site}/docs/.vitepress/config.ts`
  const base = repo.pathSet.has(config)
    ? /base:\s*["'](?<base>[^"']+)["']/.exec(repo.read(config))?.groups.base
    : null
  const root = (base ?? `/${site}/`).replace(/\/?$/, "/")
  if (rest === "index") return `${SITE}${root}`
  if (rest.endsWith("/index"))
    return `${SITE}${root}${rest.slice(FIRST, -"/index".length)}/`
  return `${SITE}${root}${rest}.html`
}

// ---- skills ----

function readSkills(repo) {
  const index = JSON.parse(repo.read(`${SKILLS_DIR}/index.json`))
  return index.skills.map(({ name, description, files }) => ({
    name,
    description,
    files: Object.fromEntries(
      files.map((file) => [file, repo.read(`${SKILLS_DIR}/${name}/${file}`)]),
    ),
  }))
}

function skillDocs(skills) {
  return skills.flatMap(({ name, description, files }) =>
    Object.entries(files)
      .filter(([file]) => file.endsWith(".md"))
      .map(([file, text]) => {
        const rel = `${name}/${file}`
        return {
          id: `${SKILLS_DIR}/${rel}`,
          kind: "skill",
          package: name,
          title:
            file === "SKILL.md" ? `Skill: ${name}` : `Skill: ${name} / ${file}`,
          description: splitFrontmatter(text).meta.description || description,
          path: `${SKILLS_DIR}/${rel}`,
          url: `${SITE}/.well-known/agent-skills/${rel}`,
          content: splitFrontmatter(text).body.trim(),
        }
      }),
  )
}

// ---- packages ----

function readPackages(repo, skills) {
  const folders = repo.paths
    .filter((path) => /^packages\/[^/]+\/package\.json$/.test(path))
    .map((path) => path.split("/")[NEXT])
  return folders.map((folder) => {
    const manifest = JSON.parse(repo.read(`packages/${folder}/package.json`))
    const readmePath = `packages/${folder}/README.md`
    const readme = repo.pathSet.has(readmePath) ? repo.read(readmePath) : ""
    const scan = packageExports(folder, manifest, repo)
    const hasExports = Object.keys(scan.exports).length > NONE
    const hasEntry = manifest.exports || manifest.main || manifest.module
    return {
      ...scan,
      cli: !hasExports && (Boolean(manifest.bin) || !hasEntry),
      name: folder,
      npm: manifest.name,
      version: manifest.version,
      license: manifest.license ?? "",
      homepage: manifest.homepage ?? "",
      bins: binNames(manifest.bin),
      description: manifest.description ?? firstParagraph(readme),
      docsUrl: hasDocsSite(folder) ? `${SITE}/${folder}/` : null,
      skill: skills.find((skill) => skill.name === folder)?.name ?? null,
    }
  })
}

function hasDocsSite(folder) {
  return [
    "store",
    "web",
    "ssx",
    "charts",
    "motion",
    "create-app",
    "engine",
    "ui",
  ].includes(folder)
}

function binNames(bin) {
  if (typeof bin === "string") return [bin]
  return bin && typeof bin === "object" ? Object.keys(bin) : []
}

function readmeDocs(repo, packages) {
  return packages
    .filter(({ name }) => repo.pathSet.has(`packages/${name}/README.md`))
    .map((pkg) => {
      const path = `packages/${pkg.name}/README.md`
      return {
        id: path,
        kind: "readme",
        package: pkg.name,
        title: `${pkg.npm} README`,
        description: pkg.description,
        path,
        url: blobUrl(path),
        content: repo.read(path),
      }
    })
}

// ---- examples ----

function readExamples(repo) {
  const roots = new Set(
    repo.paths
      .filter((path) =>
        /^examples\/(apps|games)\/[^/]+\/package\.json$/.test(path),
      )
      .map((path) => path.split("/").slice(FIRST, SECOND_PART_END).join("/")),
  )
  roots.add("examples/ijs") // the game starters
  roots.add("examples/its")
  return [...roots].map((root) => readExample(repo, root))
}

function readExample(repo, root) {
  const [, first, second] = root.split("/")
  const category = second ? first : "games"
  const name = second ?? first
  const own = repo.paths
    .filter((path) => path.startsWith(`${root}/`) && EXAMPLE_TEXT.test(path))
    .filter((path) => !EXAMPLE_SKIP.test(path.slice(root.length + NEXT)))
    .sort((a, b) => Number(!a.includes("/src/")) - Number(!b.includes("/src/")))
  const files = []
  let total = NONE
  for (const path of own) {
    const content = repo.read(path)
    if (
      content.length > MAX_EXAMPLE_FILE_CHARS ||
      total + content.length > MAX_EXAMPLE_CHARS
    )
      continue
    total += content.length
    files.push({ path: path.slice(root.length + NEXT), content })
  }
  const readme = files.find((file) => file.path === "README.md")?.content ?? ""
  return {
    name,
    category,
    path: root,
    url: treeUrl(root),
    readme,
    packages: inglorious(files),
    files,
  }
}

function inglorious(files) {
  try {
    const manifest = JSON.parse(
      files.find((file) => file.path === "package.json")?.content ?? "{}",
    )
    return Object.keys({
      ...manifest.dependencies,
      ...manifest.devDependencies,
    })
      .filter((dependency) => dependency.startsWith("@inglorious/"))
      .map((dependency) => dependency.slice("@inglorious/".length))
  } catch {
    return []
  }
}

function exampleDocs(examples) {
  return examples.map((example) => {
    const sources = example.files.filter((file) => file.path.includes("src/"))
    const uses = example.packages
      .map((name) => `@inglorious/${name}`)
      .join(", ")
    return {
      id: example.path,
      kind: "example",
      package:
        example.packages.find((name) => name !== "store") ??
        example.packages[FIRST] ??
        "examples",
      title: `Example: ${example.name}`,
      description: firstParagraph(example.readme) || `Example using ${uses}`,
      path: example.path,
      url: example.url,
      content: [
        example.readme,
        ...sources.map((file) => `// ${file.path}\n${file.content}`),
      ].join("\n\n"),
    }
  })
}

// ---- starters ----

function readStarter(repo, id) {
  const root = `stackblitz/${id}/`
  return repo.paths
    .filter(
      (path) =>
        path.startsWith(root) &&
        STARTER_TEXT.test(path) &&
        !STARTER_SKIP.test(path.slice(root.length)),
    )
    .sort((a, b) => starterRank(a) - starterRank(b) || a.localeCompare(b))
    .map((path) => ({
      path: path.slice(root.length),
      content: repo.read(path),
    }))
}

function starterRank(path) {
  if (path.endsWith("/README.md")) return RANK_README
  if (path.endsWith("/package.json")) return RANK_MANIFEST
  return path.includes("/src/") ? RANK_SOURCE : RANK_OTHER
}
