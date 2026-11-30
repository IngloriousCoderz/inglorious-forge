import type { Pool } from "@inglorious/utils/data-structures/pool.js"
import type { Vector3 } from "@inglorious/utils/vector.js"

import type { Entity, GameApi } from "../index"

/** Each particle's properties, one typed array each, in `entity.particles`. */
export type ParticlesPool = Pool<{
  x: Float64ArrayConstructor
  y: Float64ArrayConstructor
  z: Float64ArrayConstructor
  vx: Float64ArrayConstructor
  vy: Float64ArrayConstructor
  vz: Float64ArrayConstructor
  ax: Float64ArrayConstructor
  ay: Float64ArrayConstructor
  az: Float64ArrayConstructor
  /** Seconds since it was emitted. */
  age: Float64ArrayConstructor
  /** Seconds it lasts. */
  life: Float64ArrayConstructor
  /** How opaque it was emitted. */
  opacity: Float64ArrayConstructor
  /** Its colour's place in the entity's `tints`. */
  tint: Uint16ArrayConstructor
}>

/** An entity holding a crowd of particles that share its look. */
export interface ParticlesEntity extends Entity {
  position: Vector3
  particles: ParticlesPool
  /** The colours bursts used, each once. */
  tints: (string | undefined)[]
  /** Drawn for each particle, tinted; a square of `size` without one. */
  image?: unknown
  size?: Vector3
  layer?: number
}

export interface ParticlesOptions {
  /** Where bursts are sent. Defaults to `"particles"`. */
  id?: string
  /** The most particles alive at once. Defaults to 1024. */
  capacity?: number
  type?: string
  image?: unknown
  size?: Vector3
  layer?: number
  [key: string]: unknown
}

/** A particles entity with an empty pool. */
export function createParticles(options?: ParticlesOptions): ParticlesEntity

export interface BurstParams {
  /** Defaults to 1. */
  count?: number
  /** The shortest and longest a particle lasts, in seconds. Defaults to 1. */
  lifetime?: readonly [number, number]
  /** Each particle's acceleration is drawn between these, axis by axis. */
  acceleration?: readonly [
    Vector3 | readonly number[],
    Vector3 | readonly number[],
  ]
  /** The half-extent of the box particles are emitted in. */
  spread?: Vector3 | readonly number[]
  velocity?: Vector3 | readonly number[]
  /** How opaque particles start. Defaults to 1. */
  opacity?: number
  tint?: string
  position?: Vector3 | readonly number[]
}

/** Moves and fades the particles, and adds those of a `particlesBurst`. */
export function particles(): {
  update: (entity: ParticlesEntity, dt: number) => void
  particlesBurst: (entity: ParticlesEntity, params: BurstParams) => void
}

/** Sends a burst to the particles entity `into` names (`"particles"`). */
export function emitBurst(
  api: GameApi,
  params: BurstParams & { into?: string },
): void

/** Adds a burst's particles to an entity's pool, as many as fit. */
export function burst(entity: ParticlesEntity, params: BurstParams): void

/** How opaque a particle is now, fading over its life. */
export function particleOpacity(pool: ParticlesPool, index: number): number
