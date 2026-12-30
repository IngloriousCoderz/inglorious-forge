const ONE_SECOND_MS = 1000

// Outside the entities, which hold only what can be serialized.
const timers = new Map()

/**
 * @typedef {import('../../types/clock').ClockType} ClockType
 */

/**
 * The time in the store, for what changes as it passes: a deadline, a
 * countdown, "5 minutes ago". Every `intervalMs` it broadcasts `clockTick`
 * with the time, so any type can react to it too.
 * @type {ClockType}
 */
export const Clock = {
  create(entity, _, api) {
    entity.intervalMs ??= ONE_SECOND_MS
    entity.now = Date.now()

    // On a server the timer would never stop.
    if (typeof window === "undefined") return

    clearInterval(timers.get(entity.id))
    timers.set(
      entity.id,
      setInterval(() => api.notify("clockTick", Date.now()), entity.intervalMs),
    )
  },

  destroy(entity) {
    clearInterval(timers.get(entity.id))
    timers.delete(entity.id)
  },

  clockTick(entity, now) {
    entity.now = now
  },
}
