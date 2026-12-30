import { Api } from "./rendering/mount"

export interface ClockEntity {
  id?: string
  type: string
  /** The time at the last tick, in milliseconds. */
  now: number
  /** The time between ticks, read when the entity is created. Defaults to a second. */
  intervalMs: number
}

export type ClockType = {
  create(entity: ClockEntity, payload: unknown, api: Api): void
  destroy(entity: ClockEntity): void
  /** Broadcast at every tick with the time: any type can handle it. */
  clockTick(entity: ClockEntity, now: number): void
}

export declare const Clock: ClockType
