/* eslint-disable no-magic-numbers */
// The curves are known by their formulas: their numbers are the formulas'.

const NONE = 0
const WHOLE = 1
const HALF = 0.5

const BACK = 1.70158 // how far "back" curves overshoot, about 10%
const BACK_IN_OUT = BACK * 1.525
const BACK_IN = BACK + 1
const ELASTIC = (2 * Math.PI) / 3
const ELASTIC_IN_OUT = (2 * Math.PI) / 4.5
const BOUNCE = 7.5625
const BOUNCE_WIDTH = 2.75

/**
 * Easing curves: each takes a share from 0 to 1 (how far along a move is) to
 * another share, 0 at 0 and 1 at 1, that changes speed along the way. They are
 * not interpolations: feed their result to `lerp` to move between two values,
 * `lerp(from, to, easeOutCubic(t))`. A share outside [0, 1] is clamped first.
 *
 * - `easeIn…` starts slowly and speeds up, `easeOut…` starts fast and slows down,
 *   `easeInOut…` does both, slow at either end. `easeOut` is `easeIn` played
 *   backwards (`flip`): `easeOut(t) = 1 - easeIn(1 - t)`.
 * - Families, gentlest to sharpest: Sine, Quad (t²), Cubic (t³), Quart (t⁴),
 *   Quint (t⁵), Expo (2^10t); Circ follows a quarter circle. Back overshoots a
 *   little before settling, Elastic springs past the end and back, Bounce bounces
 *   like a ball dropped onto the end.
 * - `smoothstep` and `smootherstep` are the graphics names for gentle in-out
 *   curves, slow at both ends.
 *
 * The formulas are the ones at https://easings.net.
 */

export const linear = (share) => clamped(share)

export const easeInSine = (share) =>
  1 - Math.cos((clamped(share) * Math.PI) / 2)
export const easeOutSine = (share) => Math.sin((clamped(share) * Math.PI) / 2)
export const easeInOutSine = (share) =>
  -(Math.cos(Math.PI * clamped(share)) - 1) / 2

export const easeInQuad = power(2)
export const easeOutQuad = flip(easeInQuad)
export const easeInOutQuad = powerInOut(2)

export const easeInCubic = power(3)
export const easeOutCubic = flip(easeInCubic)
export const easeInOutCubic = powerInOut(3)

export const easeInQuart = power(4)
export const easeOutQuart = flip(easeInQuart)
export const easeInOutQuart = powerInOut(4)

export const easeInQuint = power(5)
export const easeOutQuint = flip(easeInQuint)
export const easeInOutQuint = powerInOut(5)

export function easeInExpo(share) {
  const t = clamped(share)
  return t === NONE ? NONE : 2 ** (10 * t - 10)
}
export const easeOutExpo = flip(easeInExpo)
export function easeInOutExpo(share) {
  const t = clamped(share)
  if (t === NONE || t === WHOLE) return t
  return t < HALF ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2
}

export const easeInCirc = (share) => 1 - Math.sqrt(1 - clamped(share) ** 2)
export const easeOutCirc = flip(easeInCirc)
export function easeInOutCirc(share) {
  const t = clamped(share)
  return t < HALF
    ? (1 - Math.sqrt(1 - (2 * t) ** 2)) / 2
    : (Math.sqrt(1 - (-2 * t + 2) ** 2) + 1) / 2
}

export function easeInBack(share) {
  const t = clamped(share)
  return BACK_IN * t ** 3 - BACK * t ** 2
}
export const easeOutBack = flip(easeInBack)
export function easeInOutBack(share) {
  const t = clamped(share)
  return t < HALF
    ? ((2 * t) ** 2 * ((BACK_IN_OUT + 1) * 2 * t - BACK_IN_OUT)) / 2
    : ((2 * t - 2) ** 2 * ((BACK_IN_OUT + 1) * (t * 2 - 2) + BACK_IN_OUT) + 2) /
        2
}

export function easeInElastic(share) {
  const t = clamped(share)
  if (t === NONE || t === WHOLE) return t
  return -(2 ** (10 * t - 10)) * Math.sin((t * 10 - 10.75) * ELASTIC)
}
export const easeOutElastic = flip(easeInElastic)
export function easeInOutElastic(share) {
  const t = clamped(share)
  if (t === NONE || t === WHOLE) return t
  const wave = Math.sin((20 * t - 11.125) * ELASTIC_IN_OUT)
  return t < HALF
    ? -(2 ** (20 * t - 10) * wave) / 2
    : (2 ** (-20 * t + 10) * wave) / 2 + 1
}

export function easeOutBounce(share) {
  let t = clamped(share)
  if (t < 1 / BOUNCE_WIDTH) return BOUNCE * t * t
  if (t < 2 / BOUNCE_WIDTH) {
    t -= 1.5 / BOUNCE_WIDTH
    return BOUNCE * t * t + 0.75
  }
  if (t < 2.5 / BOUNCE_WIDTH) {
    t -= 2.25 / BOUNCE_WIDTH
    return BOUNCE * t * t + 0.9375
  }
  t -= 2.625 / BOUNCE_WIDTH
  return BOUNCE * t * t + 0.984375
}
export const easeInBounce = flip(easeOutBounce)
export function easeInOutBounce(share) {
  const t = clamped(share)
  return t < HALF
    ? (1 - easeOutBounce(1 - 2 * t)) / 2
    : (1 + easeOutBounce(2 * t - 1)) / 2
}

/**
 * Hermite's smoothstep, `3t² - 2t³`: slow at both ends, its speed starting and
 * ending at 0.
 * @param {number} share - How far along, 0 to 1.
 * @returns {number} The eased share, 0 to 1.
 */
export function smoothstep(share) {
  const t = clamped(share)
  return t * t * (3 - 2 * t)
}

/**
 * Perlin's smootherstep, `6t⁵ - 15t⁴ + 10t³`: like smoothstep, but its
 * acceleration starts and ends at 0 too, so it sets off and settles more softly.
 * @param {number} share - How far along, 0 to 1.
 * @returns {number} The eased share, 0 to 1.
 */
export function smootherstep(share) {
  const t = clamped(share)
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/**
 * A curve played backwards: an ease in becomes an ease out and the other way
 * round, `flip(ease)(t) = 1 - ease(1 - t)`. Makes the missing half of a curve of
 * one's own.
 * @param {(share: number) => number} ease - The curve.
 * @returns {(share: number) => number} The curve flipped.
 */
export function flip(ease) {
  return (share) => WHOLE - ease(WHOLE - clamped(share))
}

/**
 * An ease in-out from an ease in: the ease in over the first half, sped up, and
 * the ease in flipped over the second, so it is slow at both ends.
 * @param {(share: number) => number} ease - The ease in.
 * @returns {(share: number) => number} The ease in-out.
 */
export function inOut(ease) {
  return (share) => {
    const t = clamped(share)
    return t < HALF ? ease(2 * t) / 2 : WHOLE - ease(2 * (WHOLE - t)) / 2
  }
}

function power(exponent) {
  return (share) => clamped(share) ** exponent
}

function powerInOut(exponent) {
  return inOut(power(exponent))
}

function clamped(share) {
  return Math.min(WHOLE, Math.max(NONE, share))
}
