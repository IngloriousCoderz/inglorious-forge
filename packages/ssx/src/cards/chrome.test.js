import { afterEach, describe, expect, it, vi } from "vitest"

import { findChrome, screenshot } from "./chrome.js"

const mockExecFile = vi.hoisted(() =>
  vi.fn((file, args, callback) => callback(null, "", "")),
)

vi.mock("node:child_process", () => ({ execFile: mockExecFile }))

describe("findChrome", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("should use the binary given", () => {
    expect(findChrome(process.execPath)).toBe(process.execPath)
  })

  it("should use CHROME_PATH", () => {
    vi.stubEnv("CHROME_PATH", process.execPath)

    expect(findChrome()).toBe(process.execPath)
  })

  it("should skip binaries that are not there", () => {
    vi.stubEnv("CHROME_PATH", process.execPath)

    expect(findChrome("/no/such/chrome")).toBe(process.execPath)
  })

  it("should throw when there is no Chrome", () => {
    vi.spyOn(process, "platform", "get").mockReturnValue("plan9")

    expect(() => findChrome("/no/such/chrome")).toThrow(/Chrome not found/)
  })
})

describe("screenshot", () => {
  it("should take a picture of the page at the card's size", async () => {
    await screenshot("/chrome", "/tmp/og.html", "/site/public/og.png", {
      width: 800,
      height: 418,
    })

    const [binary, args] = mockExecFile.mock.calls.at(-1)
    expect(binary).toBe("/chrome")
    expect(args).toContain("--headless")
    expect(args).toContain("--window-size=800,418")
    expect(args).toContain("--screenshot=/site/public/og.png")
    expect(args.at(-1)).toBe("file:///tmp/og.html")
  })

  it("should default to the Open Graph size", async () => {
    await screenshot("/chrome", "/tmp/og.html", "/site/public/og.png")

    const [, args] = mockExecFile.mock.calls.at(-1)
    expect(args).toContain("--window-size=1200,630")
  })

  it("should show the page in light mode, whatever the system's", async () => {
    await screenshot("/chrome", "/tmp/og.html", "/site/public/og.png")

    const [, args] = mockExecFile.mock.calls.at(-1)
    expect(args).toContain("--blink-settings=preferredColorScheme=1")
  })

  it("should show the page in dark mode when the card asks", async () => {
    await screenshot("/chrome", "/tmp/og.html", "/site/public/og.png", {
      colorScheme: "dark",
    })

    const [, args] = mockExecFile.mock.calls.at(-1)
    expect(args).toContain("--blink-settings=preferredColorScheme=0")
  })
})
