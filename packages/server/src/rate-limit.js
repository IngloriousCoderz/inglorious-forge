const ONE_SECOND = 1000
const QUIET_MS = ONE_SECOND
const TOKEN = 1

/**
 * A token bucket: `burst` messages at once, refilled at `perSecond`. A client
 * that keeps going over for `graceMs` should be closed, not just slowed down.
 *
 * Token bucket rather than a fixed window, which lets twice the rate through
 * across a window's edge: https://en.wikipedia.org/wiki/Token_bucket
 *
 * @param {{ perSecond: number, burst: number, graceMs: number, now: () => number }} options
 * @returns {{ allow: () => boolean, shouldClose: () => boolean }}
 */
export function createRateLimiter({ perSecond, burst, graceMs, now }) {
  let tokens = burst
  let updatedAt = now()
  let excessSince = null
  let lastDropAt = -Infinity

  return {
    allow() {
      const time = now()
      tokens = Math.min(
        burst,
        tokens + ((time - updatedAt) * perSecond) / ONE_SECOND,
      )
      updatedAt = time
      if (tokens >= TOKEN) {
        tokens -= TOKEN
        return true
      }
      // A token refilled amid ongoing drops does not end a flood: only a quiet second does.
      if (time - lastDropAt > QUIET_MS) excessSince = time
      lastDropAt = time
      return false
    },

    shouldClose() {
      return excessSince !== null && lastDropAt - excessSince >= graceMs
    },
  }
}
