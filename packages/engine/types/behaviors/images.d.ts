import type { BaseEntity } from "@inglorious/store"

/** An image to load, by id. */
export interface ImageSource {
  url: string
}

export interface ImagesEntity extends BaseEntity {
  images: Record<string, ImageSource>
}

/** A loaded image, with the id it was loaded under. */
export type LoadedImage = HTMLImageElement & { id: string }

/** Anything `drawImage` takes that a game can make itself, such as a painted canvas. */
export type MadeImage = (OffscreenCanvas | HTMLCanvasElement | ImageBitmap) & {
  id: string
}

/**
 * Loads images up front with `init`, or on demand with `load`, and hands them out by id.
 * `set` keeps an image the game made (a canvas it painted) under an id, for entities to
 * name as they name a loaded one.
 */
export function images(): {
  init: (entity: ImagesEntity) => Promise<void>
  load: (id: string, src: string) => Promise<LoadedImage>
  get: (id: string) => LoadedImage | MadeImage | undefined
  set: (
    id: string,
    image: OffscreenCanvas | HTMLCanvasElement | ImageBitmap,
  ) => MadeImage
  stop: () => void
}
