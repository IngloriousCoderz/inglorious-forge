import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { pinEdgeImports } from "./index.js"

describe("pinEdgeImports", () => {
  let cwd

  const write = (file, source) => {
    const full = path.join(cwd, "supabase", "functions", file)
    mkdirSync(path.dirname(full), { recursive: true })
    writeFileSync(full, source)
  }
  const read = (file) =>
    readFileSync(path.join(cwd, "supabase", "functions", file), "utf8")

  beforeEach(() => {
    cwd = mkdtempSync(path.join(tmpdir(), "inglorious-supabase-test-"))
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  it("points every function and shared file at the version", () => {
    write(
      "erase-account/index.ts",
      'import { serve } from "npm:@inglorious/supabase@^0.10.0/edge"\n',
    )
    write(
      "_shared/email.ts",
      "import { env } from 'npm:@inglorious/supabase@0.4/edge'\n",
    )
    write(
      "push-notify/index.ts",
      'import { createClient } from "npm:@supabase/supabase-js@2"\n',
    )

    const result = pinEdgeImports({ cwd, version: "0.19.0" })

    expect(result).toEqual({
      range: "^0.19.0",
      files: [
        path.join("supabase", "functions", "_shared", "email.ts"),
        path.join("supabase", "functions", "erase-account", "index.ts"),
      ],
    })
    expect(read("erase-account/index.ts")).toBe(
      'import { serve } from "npm:@inglorious/supabase@^0.19.0/edge"\n',
    )
    expect(read("_shared/email.ts")).toBe(
      "import { env } from 'npm:@inglorious/supabase@^0.19.0/edge'\n",
    )
  })

  it("defaults to its own version", () => {
    write(
      "a/index.ts",
      'import { serve } from "npm:@inglorious/supabase@^0.1.0/edge"\n',
    )
    const { version } = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    )

    expect(pinEdgeImports({ cwd }).range).toBe(`^${version}`)
  })
})
