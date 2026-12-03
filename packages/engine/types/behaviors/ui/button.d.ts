import type { Decorator, Entity, GameType } from "../../index"

export interface ButtonEntity extends Entity {
  state?: "default" | "pressed"
  /** True while the pointer is over it. */
  hovered?: boolean
  /** The event `pressable()` notifies when it is pressed. */
  event?: string
  /** What that event carries, if anything. */
  payload?: unknown
}

/** Looks pressed from `entityPress` to `entityRelease` (or `entityTouchStart` to `entityTouchEnd`), and announces it through `stateChange`. */
export function button(): Decorator<GameType<ButtonEntity>>

/** Notifies the button's `event`, with its `payload`, when it is pressed. */
export function pressable(): GameType<ButtonEntity>
