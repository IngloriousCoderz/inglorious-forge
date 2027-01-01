import { beforeEach, describe, expect, it, vi } from "vitest"

import { userFiles } from "./index.js"

const USER = { id: "u1" }

let bucket
let client
let session

beforeEach(() => {
  session = { user: USER }
  bucket = {
    upload: vi.fn(async () => ({ error: null })),
    remove: vi.fn(async () => ({ error: null })),
    getPublicUrl: (path) => ({ data: { publicUrl: `https://x/${path}` } }),
  }
  client = {
    auth: { getSession: async () => ({ data: { session }, error: null }) },
    storage: { from: vi.fn(() => bucket) },
  }
})

describe("userFiles", () => {
  it("uploads to the user's folder, under a new name each time", async () => {
    const files = userFiles(client, "avatars")
    const photo = new Blob(["photo"], { type: "image/jpeg" })
    const path = await files.upload(photo)

    expect(path).toMatch(/^u1\/[0-9a-f]{32}\.jpeg$/)
    expect(client.storage.from).toHaveBeenCalledWith("avatars")
    expect(bucket.upload).toHaveBeenCalledWith(path, photo, {
      contentType: "image/jpeg",
    })
    expect(await files.upload(photo)).not.toBe(path)
  })

  it("names an svg and a file of no known type", async () => {
    const files = userFiles(client, "avatars")
    const svg = new Blob(["<svg/>"], { type: "image/svg+xml" })
    expect(await files.upload(svg)).toMatch(/\.svg$/)
    expect(await files.upload(new Blob(["?"]))).toMatch(/^u1\/[0-9a-f]{32}$/)
  })

  it("throws when no one is signed in, or the upload fails", async () => {
    const files = userFiles(client, "avatars")
    const error = new Error("too large")
    bucket.upload.mockResolvedValueOnce({ error })
    await expect(files.upload(new Blob(["x"]))).rejects.toBe(error)

    session = null
    await expect(files.upload(new Blob(["x"]))).rejects.toThrow("Not signed in")
  })

  it("removes a file, and throws when it can't", async () => {
    const files = userFiles(client, "avatars")
    await files.remove("u1/a.jpeg")
    expect(bucket.remove).toHaveBeenCalledWith(["u1/a.jpeg"])

    const error = new Error("offline")
    bucket.remove.mockResolvedValueOnce({ error })
    await expect(files.remove("u1/a.jpeg")).rejects.toBe(error)
  })

  it("gives a file's address, or null without one", () => {
    const files = userFiles(client, "avatars")
    expect(files.url("u1/a.jpeg")).toBe("https://x/u1/a.jpeg")
    expect(files.url(null)).toBeNull()
  })
})
