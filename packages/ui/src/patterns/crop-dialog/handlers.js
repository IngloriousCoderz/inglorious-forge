/**
 * @typedef {import('../../../types/patterns/crop-dialog').CropHandlers} CropHandlers
 * @typedef {import('../../../types/patterns/crop-dialog').CropOptions} CropOptions
 * @typedef {import('../../../types/patterns/crop-dialog').CropEvents<string>} CropEvents
 */

import { handleRequest } from "@inglorious/store/async"

import { cropImage } from "../../controls/image-cropper/index.js"

/**
 * The handlers of a picture chosen, cropped in a `CropDialog` and saved. With
 * `handleCrop("photo", …)`, `photoSelect(file)` opens the dialog, which is open
 * while the entity has a `photoUrl`; `photoCancel` closes it, and
 * `photoSave(rect)` crops the picture and passes it to `run`. `photoStatus` and
 * `photoError` follow the saving, as in `handleRequest`.
 * @param {string} type
 * @param {CropHandlers} handlers
 * @param {CropOptions} [options]
 * @returns {CropEvents}
 */
export function handleCrop(type, handlers, { toError } = {}) {
  const { cropperId, crop, run, success, error: onError } = handlers
  /** The chosen file of each entity: state holds only its address. */
  const files = new Map()
  const url = `${type}Url`
  const status = `${type}Status`
  const error = `${type}Error`

  function close(entity, api) {
    if (!entity[url]) return
    URL.revokeObjectURL(entity[url])
    // Or the closed dialog would ask for a picture that is gone.
    api.notify(`#${cropperId}:srcChange`, "")
    files.delete(entity.id)
    entity[url] = null
  }

  return {
    [`${type}Select`](entity, file, api) {
      if (!file || entity[status] === "loading") return
      close(entity, api)
      files.set(entity.id, file)
      entity[url] = URL.createObjectURL(file)
      entity[error] = null
      api.notify(`#${cropperId}:srcChange`, entity[url])
    },

    [`${type}Cancel`](entity, _, api) {
      if (!entity[url] || entity[status] === "loading") return
      close(entity, api)
      entity[error] = null
    },

    [`${type}Save`](entity, rect, api) {
      const file = files.get(entity.id)
      if (file) api.notify(`#${entity.id}:${type}Upload`, { file, rect })
    },

    ...handleRequest(
      `${type}Upload`,
      {
        run: async ({ file, rect }, api) =>
          run(await cropImage(file, rect, crop), api),
        success(entity, result, api) {
          close(entity, api)
          success?.(entity, result, api)
        },
        error: onError,
      },
      { status, error, ...(toError && { toError }) },
    ),
  }
}
