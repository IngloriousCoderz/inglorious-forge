import type { BaseEntity } from "@inglorious/store"

import type { Handler } from "../index"

/** A sound to load, by name. */
export interface Sound {
  url: string
  /** From 0 to 1. Defaults to 1. */
  volume?: number
  loop?: boolean
}

export interface AudioEntity extends BaseEntity {
  sounds: Record<string, Sound>
}

/**
 * Plays one of the Audio entity's sounds, by name, from the Audio type's own
 * handler answering what happened: `ballBounce(entity) { playSound(entity, "bounce") }`.
 */
export function playSound(entity: AudioEntity, name: string): void

/** Stops one of the Audio entity's sounds, by name (a looping one: music). */
export function stopSound(entity: AudioEntity, name: string): void

/** What `playSound` and `stopSound` go through; the test harness listens to it. */
export const speaker: {
  play: (entity: AudioEntity, name: string) => void
  stop: (entity: AudioEntity, name: string) => void
}

/** Loads the entity's sounds, plays them through `playSound`, and hushes a hidden page. */
export function audio(): {
  create: Handler<AudioEntity>
  init: (entity: AudioEntity) => Promise<void>
  visibilityChange: Handler<AudioEntity, "hidden" | "visible">
  stop: () => void
  destroy: Handler<AudioEntity>
}
