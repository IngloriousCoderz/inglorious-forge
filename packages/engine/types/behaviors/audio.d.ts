import type { BaseEntity } from "@inglorious/store"

import type { Handler } from "../index"

/** A sound to load, by name. */
export interface Sound {
  url: string
  /** From 0 to 1. Defaults to 1. */
  volume?: number
  loop?: boolean
  /** Played from an `<audio>` element as it downloads, not decoded whole first: for music. */
  stream?: boolean
}

export interface AudioEntity extends BaseEntity {
  sounds: Record<string, Sound>
  /** How loud every sound is, from 0 to 1. Defaults to 1. */
  volume?: number
  muted?: boolean
}

/**
 * Plays one of the Audio entity's sounds, by name, from the Audio type's own
 * handler answering what happened: `ballBounce(entity) { playSound(entity, "bounce") }`.
 */
export function playSound(entity: AudioEntity, name: string): void

/** Stops one of the Audio entity's sounds, by name: every copy still playing. */
export function stopSound(entity: AudioEntity, name: string): void

/** What `playSound`, `stopSound` and loading on `create` go through; the test harness listens to it. */
export const speaker: {
  load: (entity: AudioEntity) => Promise<unknown> | undefined
  play: (entity: AudioEntity, name: string) => void
  stop: (entity: AudioEntity, name: string) => void
}

/** Loads the entity's sounds, plays them through `playSound`, follows its `volume` and `muted`, and hushes a hidden page. */
export function audio(): {
  create: Handler<AudioEntity>
  init: (entity: AudioEntity) => Promise<void>
  audioVolumeChange: Handler<AudioEntity, number>
  audioMutedChange: Handler<AudioEntity, boolean>
  visibilityChange: Handler<AudioEntity, "hidden" | "visible">
  stop: () => void
  destroy: Handler<AudioEntity>
}
