/* eslint-disable no-magic-numbers */

const UINT32_RANGE = 4294967296
const WARM_UP_DRAWS = 15

const defaultRng = fromSource(() => Math.random())

/**
 * Chooses a random value from the given arguments.
 * @param {...*} values - The values to choose from.
 * @returns {*} A randomly selected value.
 */
export const choose = defaultRng.choose

/**
 * Generates a random number.
 * - If no arguments are provided, returns a random float between 0 (inclusive) and 1 (exclusive).
 * - If one argument (`to`) is provided, returns a random integer between 0 and `to` (inclusive).
 * - If two arguments (`from`, `to`) are provided:
 *   - If they are integers, returns a random integer between `from` and `to` (inclusive).
 *   - If they are floats, returns a random float between `from` (inclusive) and `to` (exclusive).
 * - If three arguments (`from`, `to`, `step`) are provided, returns a random integer within the specified range and step.
 * @param {number} [to] - The upper bound.
 * @param {number} [from] - The lower bound.
 * @param {number} [step=1] - The step size if two or more arguments are provided.
 * @returns {number} A random number based on the provided arguments.
 */
export const random = defaultRng.random

/**
 * Generates a random binomial value.
 * The result is the difference between two random numbers.
 * @returns {number} A random binomial value.
 */
export const randomBinomial = defaultRng.randomBinomial

/**
 * Creates a generator with its own `random`, `choose` and `randomBinomial`, which give
 * the same sequence every time for the same seed (sfc32).
 *
 * Its state is four plain numbers: `getState()` returns them, and `setState()` or
 * `createRng({ state })` carries on from them. Keep them in the game state, and a
 * replay or a rewind draws the same numbers again.
 *
 * @param {number | { state: number[] }} [seed] - An integer, or a state from `getState()`. Random when omitted.
 * @returns {{ random: Function, choose: Function, randomBinomial: Function, getState: () => number[], setState: (state: number[]) => void }}
 */
export function createRng(seed = Math.floor(Math.random() * UINT32_RANGE)) {
  let a, b, c, d

  function next() {
    const t = (((a + b) | 0) + d) | 0
    d = (d + 1) | 0
    a = b ^ (b >>> 9)
    b = (c + (c << 3)) | 0
    c = (c << 21) | (c >>> 11)
    c = (c + t) | 0
    return (t >>> 0) / UINT32_RANGE
  }

  function getState() {
    return [a, b, c, d]
  }

  function setState(state) {
    ;[a, b, c, d] = state.map((value) => value | 0)
  }

  if (typeof seed === "number") {
    const mix = splitMix32(seed)
    setState([mix(), mix(), mix(), mix()])
    for (let draw = 0; draw < WARM_UP_DRAWS; draw++) next()
  } else {
    setState(seed.state)
  }

  return { ...fromSource(next), getState, setState }
}

function fromSource(next) {
  function random(...args) {
    if (!args.length) {
      return next()
    }

    if (
      args.length > 1 &&
      (!Number.isInteger(args[0]) || !Number.isInteger(args[1]))
    ) {
      const [from, to] = args
      return next() * (to - from) + from
    }

    let step, from, to

    if (args.length === 1) {
      step = 1
      from = 0
      to = args[0] + 1
    }

    if (args.length > 1) {
      step = args[2] ?? 1
      from = args[0] / step
      to = (args[1] + 1) / step
    }

    return Math.floor(next() * (to - from) + from) * step
  }

  function choose(...values) {
    if (!values.length) {
      return undefined
    }
    const index = random(values.length - 1)
    return values[index]
  }

  function randomBinomial() {
    return random() - random()
  }

  return { random, choose, randomBinomial }
}

function splitMix32(seed) {
  let state = seed | 0

  return () => {
    state = (state + 0x9e3779b9) | 0
    let z = state
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b)
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35)
    return (z ^ (z >>> 16)) | 0
  }
}
