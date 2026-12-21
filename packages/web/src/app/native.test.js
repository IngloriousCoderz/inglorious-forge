import { afterEach, describe, expect, it } from "vitest"

import { appUrl, isNative } from "."

describe("native", () => {
  afterEach(() => {
    delete globalThis.Capacitor
    delete globalThis.window
  })

  it("should return false outside Capacitor", () => {
    expect(isNative()).toBe(false)
  })

  it("should use Capacitor isNativePlatform when available", () => {
    globalThis.Capacitor = {
      isNativePlatform: () => true,
    }

    expect(isNative()).toBe(true)
  })

  it("should detect native platforms from getPlatform", () => {
    globalThis.Capacitor = {
      getPlatform: () => "ios",
    }

    expect(isNative()).toBe(true)
  })

  it("should treat web platform as non-native", () => {
    globalThis.Capacitor = {
      getPlatform: () => "web",
    }

    expect(isNative()).toBe(false)
  })

  it("should read Capacitor from window", () => {
    globalThis.window = {
      Capacitor: {
        isNative: true,
      },
    }

    expect(isNative()).toBe(true)
  })
})

describe("appUrl", () => {
  afterEach(() => {
    delete globalThis.Capacitor
    delete globalThis.location
  })

  it("uses the page's origin in a browser", () => {
    globalThis.location = { origin: "https://example.com" }

    expect(appUrl("/jobs/1", "https://app.example.com")).toBe(
      "https://example.com/jobs/1",
    )
  })

  it("uses the App Links origin in a native app", () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    globalThis.location = { origin: "capacitor://localhost" }

    expect(appUrl("/jobs/1", "https://app.example.com")).toBe(
      "https://app.example.com/jobs/1",
    )
  })

  it("falls back to the page's origin in a native app with no domain", () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    globalThis.location = { origin: "capacitor://localhost" }

    expect(appUrl("/jobs/1", "")).toBe("capacitor://localhost/jobs/1")
  })
})
