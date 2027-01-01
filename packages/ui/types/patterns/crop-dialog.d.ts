import type { BaseEntity } from "@inglorious/store"
import type {
  AsyncEvents,
  RequestHandlers,
  RequestStatus,
} from "@inglorious/store/async"
import type { Api, TemplateResult } from "@inglorious/web"

import type { CropImageOptions, CropRect } from "../controls/image-cropper"

export interface CropDialogProps {
  id?: string
  isOpen?: boolean
  /** The id of the ImageCropper entity to show. Without a `label`, it takes the `title`. */
  cropperId: string
  title?: TemplateResult | string
  description?: TemplateResult | string
  /** Defaults to `"Apply"`. */
  applyLabel?: string
  /** The apply button's text while `isSaving`. Defaults to `"Saving…"`. */
  savingLabel?: string
  /** Defaults to `"Cancel"`. */
  cancelLabel?: string
  /** The close button's accessible name. Defaults to `"Close"`. */
  closeLabel?: string
  /** Shown when the cropper cannot load its image. */
  loadErrorText?: string
  /** An error of the caller's, such as a failed upload. Wins over `loadErrorText`. */
  error?: TemplateResult | string | null
  isSaving?: boolean
  className?: string
  onCancel?: () => void
  /** Receives the cropper's `rect`. */
  onApply?: (rect: CropRect) => void
}

export type CropDialogType = {
  render(props: CropDialogProps, api: Api): TemplateResult
}

export declare const CropDialog: CropDialogType

export interface CropHandlers<
  TEntity extends BaseEntity = BaseEntity,
  TResult = any,
  TApi extends Api = Api,
  TError = string,
> extends Pick<
  RequestHandlers<TEntity, Blob, TResult, TApi, TError>,
  "success" | "error"
> {
  /** The id of the dialog's ImageCropper entity. */
  cropperId: string
  /** How `cropImage` cuts the picture, such as its `maxWidth`. */
  crop?: CropImageOptions
  /** Saves the cropped picture. */
  run: (picture: Blob, api: TApi) => Promise<TResult> | TResult
}

export interface CropOptions<TError = string> {
  /** What to store as the error, such as a translation key. Defaults to its message. */
  toError?: (error: unknown) => TError
}

/** The fields `handleCrop(type, ...)` keeps on the entity. */
export type CropFields<TType extends string, TError = string> = {
  /** The chosen picture's address: the dialog is open while there is one. */
  [K in `${TType}Url`]?: string | null
} & {
  [K in `${TType}Status`]?: RequestStatus
} & {
  [K in `${TType}Error`]?: TError | null
}

/** The events `handleCrop(type, ...)` generates, by name. */
export type CropEvents<
  TType extends string,
  TEntity extends BaseEntity = BaseEntity,
  TResult = any,
  TApi extends Api = Api,
> = {
  [K in `${TType}Select`]: (entity: TEntity, file: Blob, api: TApi) => void
} & {
  [K in `${TType}Cancel`]: (entity: TEntity, payload: void, api: TApi) => void
} & {
  [K in `${TType}Save`]: (entity: TEntity, rect: CropRect, api: TApi) => void
} & AsyncEvents<
    `${TType}Upload`,
    TEntity,
    { file: Blob; rect: CropRect },
    TResult,
    TApi
  >

/**
 * The handlers of a picture chosen, cropped in a `CropDialog` and saved. With
 * `handleCrop("photo", ...)`, `photoSelect(file)` opens the dialog, which is
 * open while the entity has a `photoUrl`, `photoCancel` closes it, and
 * `photoSave(rect)` crops the picture and passes it to `run`. `photoStatus` and
 * `photoError` follow the saving.
 */
export declare function handleCrop<
  TEntity extends BaseEntity = BaseEntity,
  TResult = any,
  TApi extends Api = Api,
  TType extends string = string,
  TError = string,
>(
  type: TType,
  handlers: CropHandlers<TEntity, TResult, TApi, TError>,
  options?: CropOptions<TError>,
): CropEvents<TType, TEntity, TResult, TApi>
