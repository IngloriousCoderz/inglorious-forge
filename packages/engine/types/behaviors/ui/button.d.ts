import type { Decorator, Entity, GameType } from "../../index"

export interface ButtonEntity extends Entity {
  state?: "default" | "pressed"
  /** True while the pointer is over it. */
  hovered?: boolean
  /** What `pressable()` notifies when it is pressed. */
  action?: string
}

/** Looks pressed from `entityPress` to `entityRelease` (or `entityTouchStart` to `entityTouchEnd`), and announces it through `stateChange`. */
export function button(): Decorator<GameType<ButtonEntity>>

/** Notifies the button's `action` when it is pressed. */
export function pressable(): GameType<ButtonEntity>
