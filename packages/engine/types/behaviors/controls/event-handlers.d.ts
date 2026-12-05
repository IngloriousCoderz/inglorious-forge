import type { Entity, Handler } from "../../index"

/** What each movement action is: `true` while held, or a stick's value from -1 to 1. */
export type Movement = Partial<Record<string, boolean | number>>

export interface MovingEntity extends Entity {
  movement?: Movement
  /** The player it belongs to, in a multiplayer game: it answers only their input. */
  playerId?: string
}

/** The handlers `createMovementEventHandlers` makes for `TName`, and their `…End`. */
export type MovementHandlers<TName extends string> = {
  [K in TName]: Handler<
    MovingEntity,
    { value?: number; playerId?: string } | undefined
  >
} & {
  [K in TName as `${K}End`]: Handler<
    MovingEntity,
    { playerId?: string } | undefined
  >
}

/** Records each action on the entity's `movement` while it is held, if the input is its own (`isOwnInput`). */
export function createMovementEventHandlers<TName extends string>(
  events: TName[],
): MovementHandlers<TName>

/**
 * Whether an input event is for the entity: always, unless the entity has a
 * `playerId` and the event was stamped with another player's.
 */
export function isOwnInput(
  entity: { playerId?: string },
  payload: unknown,
): boolean
