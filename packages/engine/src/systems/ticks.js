const ONE_SECOND = 1
const DEFAULT_MAX_PER_FRAME = 64
const NORMAL_SPEED = 1
const NO_TIME = 0
// Summed frame times fall a hair short of the interval they should reach.
const WITHIN = 1e-9

/**
 * A clock for a whole world that turns at its own rate: `atFps` for a world
 * rather than an entity. Whatever turns with the world handles `tick` (or
 * `event`) instead of `update`, and is left alone between turns while the loop
 * keeps the pointer and controls at screen rate.
 *
 * Each turn covers exactly one interval, `1 / fps` seconds, and is notified on
 * its own: time left over carries on to the next frame, so the world turns at
 * its rate whatever the screen's, and a frame that covers several intervals
 * turns several times. At most `maxPerFrame` turns happen in one frame; a world
 * that cannot keep up drops the time it is behind rather than racing to catch
 * up for ever.
 *
 * `game.timeScale` (1 when absent) is how fast the clock runs: 4 turns the world
 * four times as often, 0 holds it. It hears `pause` and `resume` itself, since
 * the store still asks systems for `update` while halted.
 *
 * @param {Object} [options]
 * @param {number} [options.fps=Infinity] - Turns a second. `Infinity` for one a frame, covering the frame.
 * @param {string} [options.event="tick"] - What a turn is called.
 * @param {number} [options.maxPerFrame=64] - The most turns in one frame.
 * @returns {Object} The system.
 */
export function ticks({
  fps = Infinity,
  event = "tick",
  maxPerFrame = DEFAULT_MAX_PER_FRAME,
} = {}) {
  const interval = ONE_SECOND / fps

  let halted = false
  let clock = NO_TIME

  return {
    pause() {
      halted = true
    },

    resume() {
      halted = false
    },

    update(entities, dt, api) {
      if (halted) return

      const timeScale = entities.game?.timeScale ?? NORMAL_SPEED
      const covered = dt * timeScale

      if (!interval) {
        if (covered) api.notify(event, covered)
        return
      }

      clock += covered

      let turns = 0
      while (clock + interval * WITHIN >= interval && turns < maxPerFrame) {
        api.notify(event, interval)
        clock -= interval
        turns++
      }

      if (turns === maxPerFrame) clock = NO_TIME
    },
  }
}
