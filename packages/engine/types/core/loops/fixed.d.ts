import type { Updatable } from "./index"

/**
 * Updates every `msPerUpdate` milliseconds. A frame covers at most a quarter of a
 * second, or one interval if that is longer, so a tab back from the background
 * does not jump.
 */
export class FixedLoop {
  start(engine: Updatable, msPerUpdate: number): Promise<void>
  /** Measures the next frame from now: the time since the last one is not played. */
  skipGap(): void
  stop(): void
}
