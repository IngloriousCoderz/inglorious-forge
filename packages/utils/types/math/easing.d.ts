/** A curve from a share in [0, 1] (clamped) to an eased share, 0 at 0 and 1 at 1. */
export type Easing = (share: number) => number

/** No easing: the share, clamped. */
export const linear: Easing

/** Starts slowly, speeds up: a quarter of a sine wave, the gentlest. */
export const easeInSine: Easing
/** Starts fast, slows down: a quarter of a sine wave, the gentlest. */
export const easeOutSine: Easing
/** Slow at both ends: a quarter of a sine wave, the gentlest. */
export const easeInOutSine: Easing

/** Starts slowly, speeds up: t². */
export const easeInQuad: Easing
/** Starts fast, slows down: t². */
export const easeOutQuad: Easing
/** Slow at both ends: t². */
export const easeInOutQuad: Easing

/** Starts slowly, speeds up: t³. */
export const easeInCubic: Easing
/** Starts fast, slows down: t³. */
export const easeOutCubic: Easing
/** Slow at both ends: t³. */
export const easeInOutCubic: Easing

/** Starts slowly, speeds up: t⁴. */
export const easeInQuart: Easing
/** Starts fast, slows down: t⁴. */
export const easeOutQuart: Easing
/** Slow at both ends: t⁴. */
export const easeInOutQuart: Easing

/** Starts slowly, speeds up: t⁵. */
export const easeInQuint: Easing
/** Starts fast, slows down: t⁵. */
export const easeOutQuint: Easing
/** Slow at both ends: t⁵. */
export const easeInOutQuint: Easing

/** Starts slowly, speeds up: 2^(10t - 10), the sharpest. */
export const easeInExpo: Easing
/** Starts fast, slows down: 2^(10t - 10), the sharpest. */
export const easeOutExpo: Easing
/** Slow at both ends: 2^(10t - 10), the sharpest. */
export const easeInOutExpo: Easing

/** Starts slowly, speeds up: a quarter circle. */
export const easeInCirc: Easing
/** Starts fast, slows down: a quarter circle. */
export const easeOutCirc: Easing
/** Slow at both ends: a quarter circle. */
export const easeInOutCirc: Easing

/** Starts slowly, speeds up: overshooting a little before settling. */
export const easeInBack: Easing
/** Starts fast, slows down: overshooting a little before settling. */
export const easeOutBack: Easing
/** Slow at both ends: overshooting a little before settling. */
export const easeInOutBack: Easing

/** Starts slowly, speeds up: springing past the end and back. */
export const easeInElastic: Easing
/** Starts fast, slows down: springing past the end and back. */
export const easeOutElastic: Easing
/** Slow at both ends: springing past the end and back. */
export const easeInOutElastic: Easing

/** Starts slowly, speeds up: bouncing like a ball dropped onto the end. */
export const easeInBounce: Easing
/** Starts fast, slows down: bouncing like a ball dropped onto the end. */
export const easeOutBounce: Easing
/** Slow at both ends: bouncing like a ball dropped onto the end. */
export const easeInOutBounce: Easing

/** Hermite's smoothstep, `3t² - 2t³`: slow at both ends. */
export function smoothstep(share: number): number

/** Perlin's smootherstep, `6t⁵ - 15t⁴ + 10t³`: softer still at both ends. */
export function smootherstep(share: number): number

/** A curve played backwards, `1 - ease(1 - t)`: an ease in becomes an ease out. */
export function flip(ease: Easing): Easing

/** An ease in-out from an ease in: slow at both ends. */
export function inOut(ease: Easing): Easing
