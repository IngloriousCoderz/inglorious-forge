import { afterEach, describe, expect, it, vi } from "vitest"

import { createNativeStorage, createSecureStorage } from "./index.js"

describe("createNativeStorage", () => {
  function preferences(initial = {}) {
    const items = new Map(Object.entries(initial))
    return {
      get: vi.fn(async ({ key }) => ({ value: items.get(key) ?? null })),
      set: vi.fn(async ({ key, value }) => {
        items.set(key, value)
      }),
      remove: vi.fn(async ({ key }) => {
        items.delete(key)
      }),
      items,
    }
  }

  afterEach(() => {
    delete globalThis.Capacitor
    delete globalThis.window
  })

  it("uses localStorage in a browser, whichever it is at the time", () => {
    const plugin = preferences()
    const storage = createNativeStorage({ plugin })
    const items = new Map()
    globalThis.window = {
      localStorage: {
        getItem: (key) => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, value),
        removeItem: (key) => items.delete(key),
      },
    }

    storage.setItem("theme", "dark")
    expect(storage.getItem("theme")).toBe("dark")
    storage.removeItem("theme")

    expect(items.has("theme")).toBe(false)
    expect(plugin.get).not.toHaveBeenCalled()
  })

  it("uses Preferences in a native app", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const plugin = preferences({ theme: "dark" })
    const storage = createNativeStorage({ plugin })

    await expect(storage.getItem("theme")).resolves.toBe("dark")
    await storage.setItem("theme", "light")
    expect(plugin.items.get("theme")).toBe("light")

    await storage.removeItem("theme")
    await expect(storage.getItem("theme")).resolves.toBe(null)
  })
})

describe("createSecureStorage", () => {
  afterEach(() => {
    delete globalThis.Capacitor
  })

  function keychain(items = new Map()) {
    return {
      getData: vi.fn(async ({ key }) => {
        if (!items.has(key)) throw new Error("No data found")
        return { value: items.get(key) }
      }),
      setData: vi.fn(async ({ key, value }) => {
        items.set(key, value)
      }),
      deleteData: vi.fn(async ({ key }) => {
        items.delete(key)
      }),
      isDataSaved: vi.fn(async ({ key }) => ({ isSaved: items.has(key) })),
    }
  }

  it("keeps secrets in the Keychain in a native app", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const items = new Map()
    const plugin = keychain(items)
    const storage = createSecureStorage({ plugin })

    await expect(storage.getItem("token")).resolves.toBe(null)
    await storage.setItem("token", "secret")
    await expect(storage.getItem("token")).resolves.toBe("secret")
    await storage.removeItem("token")
    expect(items.has("token")).toBe(false)
  })

  it("rejects when a saved secret can't be read, rather than reading null", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const plugin = keychain(new Map([["token", "secret"]]))
    const failure = new Error("Failed to get data")
    plugin.getData.mockRejectedValueOnce(failure)
    const storage = createSecureStorage({ plugin })

    await expect(storage.getItem("token")).rejects.toBe(failure)
    await expect(storage.getItem("token")).resolves.toBe("secret")
  })

  it("reads each secret from the plugin once", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const plugin = keychain(new Map([["token", "secret"]]))
    const storage = createSecureStorage({ plugin })

    await Promise.all([storage.getItem("token"), storage.getItem("token")])
    await expect(storage.getItem("token")).resolves.toBe("secret")
    await storage.setItem("token", "renewed")
    await expect(storage.getItem("token")).resolves.toBe("renewed")
    await storage.removeItem("token")
    await expect(storage.getItem("token")).resolves.toBe(null)

    expect(plugin.getData).toHaveBeenCalledTimes(1)
  })

  it("reads from the plugin again after a failed write", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const plugin = keychain(new Map([["token", "secret"]]))
    const failure = new Error("Failed to save data")
    plugin.setData.mockRejectedValueOnce(failure)
    const storage = createSecureStorage({ plugin })

    await expect(storage.setItem("token", "renewed")).rejects.toBe(failure)
    await expect(storage.getItem("token")).resolves.toBe("secret")
  })

  it("rejects when it can't tell whether a secret is saved", async () => {
    globalThis.Capacitor = { isNativePlatform: () => true }
    const plugin = keychain()
    const failure = new Error("Interaction not allowed")
    plugin.getData.mockRejectedValueOnce(failure)
    plugin.isDataSaved.mockRejectedValueOnce(new Error("Bridge not ready"))
    const storage = createSecureStorage({ plugin })

    await expect(storage.getItem("token")).rejects.toBe(failure)
  })

  it("uses localStorage in a browser", () => {
    const items = new Map()
    globalThis.window = {
      localStorage: {
        getItem: (key) => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, value),
      },
    }

    createSecureStorage({ plugin: {} }).setItem("token", "secret")

    expect(items.get("token")).toBe("secret")
    delete globalThis.window
  })
})
