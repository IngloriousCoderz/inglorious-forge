import type { Updatable } from "./index"

/**
 * Updates once per animation frame, as fast as the screen takes it. A frame covers
 * at most a quarter of a second, so a tab back from the background does not jump.
 */
export class AnimationFrameLoop {
  start(engine: Updatable, msPerUpdate?: number): void
  /** Measures the next frame from now: the time since the last one is not played. */
  skipGap(): void
  stop(): void
}
