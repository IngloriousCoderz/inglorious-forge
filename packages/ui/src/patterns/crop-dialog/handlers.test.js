import { createStore } from "@inglorious/store"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { cropImage, ImageCropper } from "../../controls/image-cropper/index.js"
import { handleCrop } from "./index.js"

vi.mock("../../controls/image-cropper/image.js", () => ({
  cropImage: vi.fn(async () => "cropped"),
  decodeImage: vi.fn(),
}))

const rect = { x: 0, y: 0, w: 1, h: 1 }
const crop = { aspectRatio: 1, maxWidth: 512 }
const file = new Blob(["photo"], { type: "image/png" })

let run
let store
const profile = () => store.getState().profile
const settle = () => new Promise((resolve) => setTimeout(resolve))

beforeEach(() => {
  let count = 0
  vi.stubGlobal(
    "URL",
    Object.assign(Object.create(URL), {
      createObjectURL: vi.fn(() => `blob:${++count}`),
      revokeObjectURL: vi.fn(),
    }),
  )
  run = vi.fn(async () => "me/photo.jpeg")
  store = createStore({
    types: {
      ImageCropper,
      Profile: handleCrop(
        "photo",
        {
          cropperId: "cropper",
          crop,
          run: (picture) => run(picture),
          success(entity, path) {
            entity.path = path
          },
        },
        { toError: () => "unknown" },
      ),
    },
    entities: {
      profile: { type: "Profile" },
      cropper: { type: "ImageCropper" },
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe("handleCrop", () => {
  it("opens on the chosen picture", () => {
    store.notify("#profile:photoSelect", file)

    expect(profile().photoUrl).toBe("blob:1")
    expect(store.getState().cropper.src).toBe("blob:1")
  })

  it("crops the picture, saves it and closes", async () => {
    store.notify("#profile:photoSelect", file)
    store.notify("#profile:photoSave", rect)
    expect(profile().photoStatus).toBe("loading")
    await settle()

    expect(cropImage).toHaveBeenCalledWith(file, rect, crop)
    expect(run).toHaveBeenCalledWith("cropped")
    expect(profile()).toMatchObject({
      photoUrl: null,
      photoStatus: "success",
      path: "me/photo.jpeg",
    })
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1")
    expect(store.getState().cropper.src).toBe("")
  })

  it("stays open on a failure, to try again", async () => {
    run.mockRejectedValueOnce(new Error("offline"))
    store.notify("#profile:photoSelect", file)
    store.notify("#profile:photoSave", rect)
    await settle()
    expect(profile()).toMatchObject({
      photoUrl: "blob:1",
      photoError: "unknown",
    })

    store.notify("#profile:photoSave", rect)
    await settle()
    expect(profile()).toMatchObject({ photoUrl: null, photoError: null })
  })

  it("closes on cancel, but not while it saves", async () => {
    store.notify("#profile:photoSelect", file)
    store.notify("#profile:photoSave", rect)
    store.notify("#profile:photoCancel")
    expect(profile().photoUrl).toBe("blob:1")
    await settle()

    store.notify("#profile:photoSelect", file)
    store.notify("#profile:photoCancel")
    expect(profile().photoUrl).toBeNull()

    store.notify("#profile:photoSave", rect)
    await settle()
    expect(run).toHaveBeenCalledOnce()
  })
})
