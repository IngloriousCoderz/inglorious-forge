/** Returns `undefined` when no values are supplied. */
export function choose(): undefined

/** Chooses a random supplied value. */
export function choose<T>(value: T, ...values: T[]): T

/** Generates a random number for the supplied bounds and step. */
export function random(): number
export function random(to: number): number
export function random(from: number, to: number): number
export function random(from: number, to: number, step: number): number

/** Generates a random value between two independent random values. */
export function randomBinomial(): number

/** A generator whose draws repeat for the same seed or state. */
export interface Rng {
  choose(): undefined
  choose<T>(value: T, ...values: T[]): T
  random(): number
  random(to: number): number
  random(from: number, to: number): number
  random(from: number, to: number, step: number): number
  randomBinomial(): number
  /** Four plain numbers to keep in the game state. */
  getState(): number[]
  setState(state: number[]): void
}

/** Creates a seeded generator (sfc32): an integer seed, or a state from `getState()`. Random when omitted. */
export function createRng(seed?: number | { state: number[] }): Rng
