#!/usr/bin/env node
// Writes the projects in stackblitz/ from the create-app and create-game
// templates, with published versions in place of workspace ones, so StackBlitz
// can open them straight from GitHub, and the short addresses on inglorious.dev
// that redirect to them (inglorious.dev/new/<project>). Each project comes with
// the agent skills the scaffolders install, for Claude Code, for the agents that
// read .agents/skills, and for Bolt.
//
//   node scripts/stackblitz.mjs           writes them
//   node scripts/stackblitz.mjs --check   exits 1 if they are out of date

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

import * as prettier from "prettier"

import { skillsFor } from "../packages/create-app/bin/lib/skills.js"
import { SKILLS as GAME_SKILLS } from "../packages/create-game/bin/lib/skills.js"
import { writeViteConfig } from "../packages/create-game/bin/lib/vite.js"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const OUTPUT = join(ROOT, "stackblitz")
const REDIRECTS = join(ROOT, "docs", "forge", "new")
const SKILLS_SOURCE = join(ROOT, "docs", "forge", ".well-known", "agent-skills")
const SKILLS_DIRS = [".agents/skills", ".claude/skills"]
const STACKBLITZ =
  "https://stackblitz.com/github/IngloriousCoderz/inglorious-forge/tree/main/stackblitz"
const INDENTATION = 2
// The templates have no license, as the projects made from them belong to whoever
// makes them. These examples are published, under the license of the forge.
const LICENSE = "MIT"
const EXIT_OUTDATED = 1

const SKIPPED_FILES = new Set([
  "eslint.config.js",
  "eslint.config.ts",
  ".prettierignore",
  ".prettierrc.yml",
  "vercel.json",
])
const SKIPPED_SCRIPTS = new Set(["lint", "format"])
const SKIPPED_DEPENDENCIES = new Set([
  "@inglorious/eslint-config",
  "@typescript-eslint/eslint-plugin",
  "@typescript-eslint/parser",
  "@typescript/native",
  "eslint",
  "jiti",
  "prettier",
  "rollup-plugin-minify-template-literals",
  "sharp",
  "svgo",
  "vite-plugin-image-optimizer",
])

const appViteConfig = (define = "") => `import path from "node:path"
import { fileURLToPath } from "node:url"

import { hmr } from "@inglorious/vite-plugin-hmr"
import { defineConfig } from "vite"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({${define}
  plugins: [hmr()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
})
`

const APP_FEATURES = {
  renderer: "lit-html",
  ui: false,
  languages: [],
  analytics: false,
  auth: false,
  push: false,
}

const PROJECTS = {
  app: {
    skills: skillsFor({ baseTemplate: "js", ...APP_FEATURES }),
    file: "src/app/message/index.js",
    template: "packages/create-app/templates/js",
    title: "Inglorious App",
    description: "An Inglorious Web app, ready to run on StackBlitz",
    create: "pnpm create @inglorious/app",
    overrides: { "vite.config.js": appViteConfig() },
  },
  "app-ts": {
    skills: skillsFor({ baseTemplate: "ts", ...APP_FEATURES }),
    file: "src/app/message/index.ts",
    template: "packages/create-app/templates/ts",
    title: "Inglorious App (TypeScript)",
    description:
      "An Inglorious Web app in TypeScript, ready to run on StackBlitz",
    create: "pnpm create @inglorious/app --template=ts",
    overrides: {
      "vite.config.ts": appViteConfig(`
  define: {
    "process.env": {},
  },
`),
    },
  },
  game: {
    skills: GAME_SKILLS,
    file: "src/game.ijs",
    template: "packages/create-game/templates/ijs",
    title: "Inglorious Game",
    description:
      "An Inglorious Engine game in IngloriousScript, ready to run on StackBlitz",
    create: "pnpm create @inglorious/game",
    overrides: { "vite.config.js": gameViteConfig("ijs") },
  },
  "game-ts": {
    skills: GAME_SKILLS,
    file: "src/game.its",
    template: "packages/create-game/templates/its",
    title: "Inglorious Game (TypeScript)",
    description:
      "An Inglorious Engine game in IngloriousScript with TypeScript, ready to run on StackBlitz",
    create: "pnpm create @inglorious/game --template=its",
    overrides: { "vite.config.js": gameViteConfig("its") },
  },
}

const check = process.argv.includes("--check")
const outdated = []

const outputs = [{ dir: REDIRECTS, files: await redirectFiles() }]
for (const [name, project] of Object.entries(PROJECTS)) {
  outputs.push({
    dir: join(OUTPUT, name),
    files: await projectFiles(name, project),
  })
}

for (const { dir, files } of outputs) {
  if (check) {
    outdated.push(...compare(dir, files))
  } else {
    rmSync(dir, { recursive: true, force: true })
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), content)
    }
  }
}

if (outdated.length) {
  for (const path of outdated) console.error(`  ${path} is out of date`)
  console.error("\nRun `node scripts/stackblitz.mjs` to update them.")
  process.exit(EXIT_OUTDATED)
}

async function redirectFiles() {
  const files = {}

  for (const [name, project] of Object.entries(PROJECTS)) {
    const url = `${STACKBLITZ}/${name}?file=${project.file}`
    const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex" />
    <meta http-equiv="refresh" content="0; url=${url}" />
    <link rel="canonical" href="${url}" />
    <title>${project.title} on StackBlitz</title>
    <script>
      location.replace("${url}")
    </script>
  </head>
  <body>
    <p>Opening <a href="${url}">${project.title} on StackBlitz</a>…</p>
  </body>
</html>
`
    files[`${name}/index.html`] = await format("index.html", page)
  }

  return files
}

function gameViteConfig(template) {
  const dir = mkdtempSync(join(tmpdir(), "stackblitz-"))
  writeViteConfig(dir, { template, pwa: false })
  const config = readFileSync(join(dir, "vite.config.js"), "utf-8")
  rmSync(dir, { recursive: true })
  return config
}

async function projectFiles(name, project) {
  const templateDir = join(ROOT, project.template)
  const files = {}

  for (const file of listFiles(templateDir)) {
    const base = file.split("/").pop()
    if (SKIPPED_FILES.has(base)) continue
    const target =
      base === "gitignore" ? file.replace(/gitignore$/, ".gitignore") : file
    files[target] = readFileSync(join(templateDir, file))
  }

  files["package.json"] = toPackageJson(
    JSON.parse(files["package.json"].toString()),
    name,
    project,
  )
  files["README.md"] = toReadme(files["README.md"].toString(), name, project)
  files.LICENSE = readFileSync(join(ROOT, "LICENSE"))
  files[".gitignore"] = files[".gitignore"]
    .toString()
    .replace(/\n# Agent skills\n\/\.\*\/skills\/\n/, "")
  files[".bolt/prompt"] = boltPrompt(project)
  Object.assign(files, project.overrides)

  for (const [path, content] of Object.entries(files)) {
    if (typeof content === "string") files[path] = await format(path, content)
  }

  return { ...files, ...skillFiles(project.skills) }
}

function skillFiles(skills) {
  const files = {}

  for (const skill of skills) {
    const dir = join(SKILLS_SOURCE, skill)
    for (const file of listFiles(dir)) {
      for (const skillsDir of SKILLS_DIRS) {
        files[`${skillsDir}/${skill}/${file}`] = readFileSync(join(dir, file))
      }
    }
  }

  return files
}

function boltPrompt(project) {
  const [entry, ...rest] = project.skills
  const skills = rest.map((skill) => `.agents/skills/${skill}/SKILL.md`)

  return `This project uses Inglorious Forge, a framework with its own conventions: it is not React, Vue or Svelte. Before writing code, read .agents/skills/${entry}/SKILL.md, then the skills it points to for the task:

${skills.map((skill) => `- ${skill}`).join("\n")}

Follow the skills over what you know of other frameworks.
`
}

function toPackageJson(pkg, name, project) {
  const result = {
    name: `inglorious-${name}`,
    version: pkg.version,
    type: pkg.type,
    imports: pkg.imports,
    private: true,
    description: project.description,
    license: LICENSE,
    scripts: Object.fromEntries(
      Object.entries(pkg.scripts).filter(([key]) => !SKIPPED_SCRIPTS.has(key)),
    ),
    dependencies: toPublished(pkg.dependencies),
    devDependencies: toPublished(pkg.devDependencies),
    stackblitz: { installDependencies: true, startCommand: "npm run dev" },
  }

  return JSON.stringify(result, null, INDENTATION) + "\n"
}

function toPublished(dependencies = {}) {
  return Object.fromEntries(
    Object.entries(dependencies)
      .filter(([dependency]) => !SKIPPED_DEPENDENCIES.has(dependency))
      .map(([dependency, version]) => [
        dependency,
        version.startsWith("workspace:") ? "latest" : version,
      ]),
  )
}

function toReadme(readme, name, project) {
  const intro = `> Running on StackBlitz with the latest published packages, and the Inglorious agent skills installed for coding agents. To start a project of your own, run \`${project.create}\`.`

  return readme
    .split("\n")
    .filter((line) => !/`pnpm (lint|format)`/.test(line))
    .join("\n")
    .replace(/\bpnpm install\b/g, "npm install")
    .replace(/\bpnpm ([\w:]+)/g, "npm run $1")
    .replace(/^# .*$/m, `# ${project.title}\n\n${intro}`)
}

async function format(path, content) {
  const options = await prettier.resolveConfig(join(ROOT, "package.json"))
  const info = await prettier.getFileInfo(path)
  if (!info.inferredParser) return content
  return prettier.format(content, { ...options, filepath: path })
}

function compare(dir, files) {
  const expected = Object.keys(files)
  const actual = existsSync(dir) ? listFiles(dir) : []
  const paths = new Set([...expected, ...actual])

  return [...paths]
    .filter((path) => {
      const target = join(dir, path)
      if (!files[path] || !existsSync(target)) return true
      return !Buffer.from(files[path]).equals(readFileSync(target))
    })
    .map((path) => relative(ROOT, join(dir, path)))
}

function listFiles(dir, base = dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry)
    if (entry === "node_modules") return []
    if (statSync(path).isDirectory()) return listFiles(path, base)
    return [relative(base, path)]
  })
}
