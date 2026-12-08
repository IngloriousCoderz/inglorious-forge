import { afterEach, describe, expect, it, vi } from "vitest"

import { downloadAudio } from "."

describe("downloadAudio", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("returns a blob: URL for the downloaded file", async () => {
    const blob = new Blob(["sound"], { type: "audio/mpeg" })
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, blob: async () => blob })),
    )
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:song")

    const headers = { Authorization: "Bearer token" }
    const src = await downloadAudio("/song.mp3", { headers })

    expect(src).toBe("blob:song")
    expect(fetch).toHaveBeenCalledWith("/song.mp3", { headers })
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob)
  })

  it("fails on a status that isn't OK", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 404 })),
    )

    await expect(downloadAudio("/missing.mp3")).rejects.toThrow("HTTP 404")
  })
})
