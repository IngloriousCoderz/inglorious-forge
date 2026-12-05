/**
 * Turns held input into movement flags on an entity: `true` while a key or button
 * is held, and the axis's value for a stick, from -1 to 1.
 *
 * Each handler is named after the action it answers to, so it needs no addressing:
 * the store already broadcasts `moveLeft` to every type that handles it, and the
 * movement is stored on whichever entity asked for these. In a multiplayer game
 * an entity with a `playerId` answers only that player's input (see `isOwnInput`).
 *
 * @example
 * ```js
 * const Actor = [modernControls(), createMovementEventHandlers(["moveLeft"])]
 * ```
 */
export function createMovementEventHandlers(events) {
  return events.reduce((acc, eventName) => {
    acc[eventName] = (entity, payload) => {
      if (!isOwnInput(entity, payload)) return
      entity.movement ??= {}
      entity.movement[eventName] = payload?.value ?? true
    }

    acc[`${eventName}End`] = (entity, payload) => {
      if (!entity.movement || !isOwnInput(entity, payload)) return

      entity.movement[eventName] = false
    }

    return acc
  }, {})
}

/**
 * Whether an input event is for this entity: always, unless the entity belongs
 * to a player (`playerId`) and the event came from another one.
 *
 * Over multiplayer, `@inglorious/server` stamps every event with the `playerId`
 * of whoever sent it, and the client stamps its own the same way, so the other
 * player's `moveLeft` arrives with their id. The sender is checked rather than
 * a target named in the event because a client chooses what it puts in an
 * event, but not the `playerId` the server stamps over it.
 *
 * @param {{ playerId?: string }} entity
 * @param {any} payload - The input event's payload.
 * @returns {boolean}
 */
export function isOwnInput(entity, payload) {
  const sender = payload?.playerId
  return !entity.playerId || !sender || sender === entity.playerId
}
