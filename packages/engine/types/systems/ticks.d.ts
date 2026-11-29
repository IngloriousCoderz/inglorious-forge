import type { GameSystem } from "../index"

/**
 * Notifies `event` `fps` times a second, for a world that turns at its own rate.
 * Each turn covers exactly `1 / fps` seconds; leftover time carries on to the
 * next frame, and a long frame turns several times, up to `maxPerFrame`.
 * `game.timeScale` speeds the clock up or slows it down. Stops on `pause`,
 * starts again on `resume`.
 */
export function ticks(options?: {
  /** Defaults to `Infinity`: one turn a frame, covering the frame. */
  fps?: number
  /** Defaults to `"tick"`. */
  event?: string
  /** Defaults to 64. Time beyond it is dropped rather than caught up on. */
  maxPerFrame?: number
}): GameSystem
