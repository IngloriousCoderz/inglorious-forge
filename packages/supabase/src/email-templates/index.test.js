import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { pushEmailTemplates } from "./index.js"

const REF = "abcdefghijklmnop"
const CONFIG = `project_id = "app"

[auth]
site_url = "http://127.0.0.1:3000"

[auth.email.template.magic_link]
subject = "Your code"
content_path = "./supabase/templates/magic_link.html"

# [auth.email.template.invite]
# content_path = "./supabase/templates/invite.html"

[auth.sms]
enable_signup = false
`

describe("pushEmailTemplates", () => {
  let cwd

  beforeEach(() => {
    cwd = mkdtempSync(path.join(tmpdir(), "inglorious-supabase-test-"))
    mkdirSync(path.join(cwd, "supabase", ".temp"), { recursive: true })
    mkdirSync(path.join(cwd, "supabase", "templates"))
    writeFileSync(path.join(cwd, "supabase", ".temp", "project-ref"), REF)
    writeFileSync(path.join(cwd, "supabase", "config.toml"), CONFIG)
    writeFileSync(
      path.join(cwd, "supabase", "templates", "magic_link.html"),
      "{{ .Token }}",
    )
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  it("pushes a config that declares only the email templates", () => {
    let pushed
    const cli = (args) => {
      const workdir = args[args.indexOf("--workdir") + 1]
      pushed = {
        args,
        config: readFileSync(
          path.join(workdir, "supabase", "config.toml"),
          "utf8",
        ),
        template: readFileSync(
          path.join(workdir, "supabase", "templates", "magic_link.html"),
          "utf8",
        ),
        workdir,
      }
    }

    const result = pushEmailTemplates({ cwd, cli })

    expect(result).toEqual({ ref: REF, names: ["magic_link"] })
    expect(pushed.args).toEqual([
      "config",
      "push",
      "--workdir",
      pushed.workdir,
      `--remote=${REF}`,
    ])
    expect(pushed.config).toBe(`project_id = "app"

[auth.email.template.magic_link]
subject = "Your code"
content_path = "./supabase/templates/magic_link.html"
`)
    expect(pushed.template).toBe("{{ .Token }}")
    expect(existsSync(pushed.workdir)).toBe(false)
  })

  it("fails without templates", () => {
    writeFileSync(path.join(cwd, "supabase", "config.toml"), "[auth]\n")

    expect(() => pushEmailTemplates({ cwd, cli: () => {} })).toThrow(
      "No email templates",
    )
  })
})
