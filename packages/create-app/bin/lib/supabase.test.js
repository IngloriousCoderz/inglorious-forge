import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { REDIRECT_PROVIDERS } from "./auth.js"
import { addSupabaseConfig } from "./supabase.js"

const PROVIDERS_ENV = "supabase/.env.example"
const FUNCTIONS_ENV = "supabase/functions/.env.example"

describe("addSupabaseConfig", () => {
  let targetDir

  const read = (file) => readFileSync(path.join(targetDir, file), "utf-8")
  const has = (file) => existsSync(path.join(targetDir, file))

  beforeEach(() => {
    targetDir = mkdtempSync(path.join(tmpdir(), "create-app-test-"))
  })

  afterEach(() => {
    rmSync(targetDir, { recursive: true, force: true })
  })

  it("lists every variable config.toml reads", () => {
    addSupabaseConfig(targetDir, {
      auth: true,
      authMethods: ["password", "google", "apple", ...REDIRECT_PROVIDERS],
    })

    const used = [...read("supabase/config.toml").matchAll(/env\((\w+)\)/g)]
    const listed = [...read(PROVIDERS_ENV).matchAll(/^(\w+)=$/gm)]
    expect(listed.map(([, name]) => name).sort()).toEqual(
      used.map(([, name]) => name).sort(),
    )
    expect(listed).toHaveLength(14)
  })

  it("asks for the native client IDs only in a mobile app", () => {
    const options = { auth: true, authMethods: ["password", "google"] }

    addSupabaseConfig(targetDir, options)
    expect(read(PROVIDERS_ENV)).not.toContain("iOS")

    addSupabaseConfig(targetDir, { ...options, mobile: true })
    expect(read(PROVIDERS_ENV)).toContain("web and iOS client IDs")
  })

  it("writes no example without providers or secrets", () => {
    addSupabaseConfig(targetDir, { auth: true, authMethods: ["password"] })

    expect(has(PROVIDERS_ENV)).toBe(false)
    expect(has(FUNCTIONS_ENV)).toBe(false)
  })

  it("lists only the secrets of push without sign-in", () => {
    addSupabaseConfig(targetDir, { auth: false, push: true })

    expect(has(PROVIDERS_ENV)).toBe(false)
    expect(read(FUNCTIONS_ENV)).toContain("# FCM_SERVICE_ACCOUNT=\n")
    expect(read(FUNCTIONS_ENV)).not.toContain("APPLE_")
  })

  it("lists the key that revokes Apple's tokens", () => {
    addSupabaseConfig(targetDir, { auth: true, authMethods: ["code", "apple"] })

    const example = read(FUNCTIONS_ENV)
    expect(example).toContain("# APPLE_TEAM_ID=\n")
    expect(example).toContain("# APPLE_KEY_ID=\n")
    expect(example).toContain("# APPLE_PRIVATE_KEY=\n")
    expect(example).toContain("with \\n between its lines")
    expect(example).not.toContain("FCM_SERVICE_ACCOUNT")
  })

  it("leaves every function secret commented out", () => {
    addSupabaseConfig(targetDir, {
      auth: true,
      authMethods: ["code", "apple"],
      push: true,
    })

    const lines = read(FUNCTIONS_ENV).split("\n").filter(Boolean)
    expect(lines.every((line) => line.startsWith("#"))).toBe(true)
  })
})
