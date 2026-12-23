import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { passkeyOrigins } from "./index.js"

const FINGERPRINT =
  "C1:0B:E5:7A:00:FF:10:20:30:40:50:60:70:80:90:A0:B0:C0:D0:E0:F0:01:02:03:04:05:06:07:08:09:0A:07"

describe("passkeyOrigins", () => {
  let root

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "inglorious-capacitor-origins-"))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  function origins(native, plugins) {
    writeFileSync(path.join(root, "package.json"), JSON.stringify({ native }))
    const env = {
      CAPACITOR_CONFIG: JSON.stringify({ appId: "com.example.app", plugins }),
    }
    return passkeyOrigins({ root, env })
  }

  it("lists the website and an APK key hash for each signing key", async () => {
    const result = await origins(
      { android: { sha256: [FINGERPRINT] } },
      { CapacitorPasskey: { origin: "https://app.example.com" } },
    )

    expect(result).toEqual([
      "https://app.example.com",
      "android:apk-key-hash:wQvlegD_ECAwQFBgcICQoLDA0ODwAQIDBAUGBwgJCgc",
    ])
  })

  it("is empty without passkeys or signing keys", async () => {
    expect(await origins({})).toEqual([])
  })
})
