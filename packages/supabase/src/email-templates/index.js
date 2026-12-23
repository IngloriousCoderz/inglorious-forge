import { execFileSync } from "node:child_process"
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import process from "node:process"

import { linkedProject } from "../project/index.js"

const CONFIG = path.join("supabase", "config.toml")
const EMAIL_SECTION = /^\[auth\.email\.(?:template|notification)\.(\w+)\]\s*$/
const SECTION = /^\s*\[/
const COMMENT = /^\s*#/
const PROJECT_ID = /^project_id\s*=.*$/m
const CONTENT_PATH = /^\s*content_path\s*=\s*"([^"]+)"/m

/**
 * Sends the email templates and subjects in `supabase/config.toml` to the
 * linked project, and nothing else of the file: `supabase config push` with
 * a config that declares only them, so the Site URL, the providers and every
 * other setting of the hosted project stay as they are. The CLI shows the
 * changes and asks before it applies them.
 *
 * @param {{ cwd?: string, cli?: (args: string[]) => void }} [options]
 * @returns {{ ref: string, names: string[] }}
 */
export function pushEmailTemplates({
  cwd = process.cwd(),
  cli = supabaseCliInteractive,
} = {}) {
  const { ref } = linkedProject(cwd)
  const config = readFileSync(path.join(cwd, CONFIG), "utf8")
  const sections = emailSections(config)
  if (!sections.length) {
    throw new Error(`No email templates in ${CONFIG}`)
  }

  const workdir = mkdtempSync(path.join(tmpdir(), "inglorious-supabase-"))
  try {
    mkdirSync(path.join(workdir, "supabase"))
    const [projectId] = config.match(PROJECT_ID) ?? []
    writeFileSync(
      path.join(workdir, CONFIG),
      [projectId, ...sections.map(({ text }) => text)]
        .filter(Boolean)
        .join("\n\n") + "\n",
    )
    for (const { text } of sections) {
      const [, content] = text.match(CONTENT_PATH) ?? []
      if (!content) continue
      const target = path.join(workdir, content)
      mkdirSync(path.dirname(target), { recursive: true })
      copyFileSync(path.join(cwd, content), target)
    }
    cli(["config", "push", "--workdir", workdir, `--remote=${ref}`])
  } finally {
    rmSync(workdir, { recursive: true, force: true })
  }
  return { ref, names: sections.map(({ name }) => name) }
}

function emailSections(config) {
  const sections = []
  let current = null
  for (const line of config.split("\n")) {
    const [, name] = line.match(EMAIL_SECTION) ?? []
    if (name) {
      current = { name, lines: [line] }
      sections.push(current)
    } else if (SECTION.test(line)) {
      current = null
    } else if (current && !COMMENT.test(line)) {
      current.lines.push(line)
    }
  }
  return sections.map(({ name, lines }) => ({
    name,
    text: lines.join("\n").trimEnd(),
  }))
}

function supabaseCliInteractive(args) {
  execFileSync("supabase", args, { stdio: "inherit" })
}
