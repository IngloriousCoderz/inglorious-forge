import { findCollision } from "../../collision/detection.js"

const HAND = "hand"
const DEFAULT_CURSOR = "arrow"

/**
 * A pointer that turns into a hand over anything there is room to press.
 *
 * Anything with a hitbox that answers `entityPress` is something a press would do
 * something to, so the pointer going over one of those is the game saying "this does
 * something" the way a desktop does. A hitbox that only blocks, like a veil behind a
 * dialog, keeps the arrow.
 * Written as a decorator rather than as part of the mouse itself, so a game that has
 * nothing to press -- or a mouse that is meant to stay a crosshair whatever it is
 * over -- simply leaves it out.
 *
 * @param {Object} [cursors] - What the pointer is when it is not over anything.
 * @param {string} [cursors.off] - The cursor away from anything pressable.
 */
export function hover({ off = DEFAULT_CURSOR } = {}) {
  return (type) => ({
    create(entity, payload, api) {
      type.create?.(entity, payload, api)

      entity.cursor ??= off
    },

    mouseMove(entity, position, api) {
      type.mouseMove?.(entity, position, api)

      point(entity, api, off)
    },

    mouseDown(entity, position, api) {
      type.mouseDown?.(entity, position, api)

      point(entity, api, off)
    },

    mouseUp(entity, position, api) {
      type.mouseUp?.(entity, position, api)

      point(entity, api, off)
    },
  })
}

/**
 * Puts the hand up or takes it down again, and tells what it went over and off:
 * `entityHoverStart` and `entityHoverEnd` with the entity's id, which `button()` turns
 * into `hovered` so it can light up.
 *
 * Something pressable under the pointer, or something pressed whatever the pointer has
 * wandered off to since: a drag that started on a control should not flicker back
 * while it is still being held.
 */
function point(entity, api, off) {
  const held = entity.pressedId ?? findCollision(entity, api.getEntities())?.id

  entity.cursor = held && answersPresses(held, api) ? HAND : off

  if (held === entity.hoveredId) return
  if (entity.hoveredId) api.notify("entityHoverEnd", entity.hoveredId)
  if (held) api.notify("entityHoverStart", held)
  entity.hoveredId = held
}

/**
 * Whether pressing an entity does anything: its type answers `entityPress`. Something
 * can be in the way of the pointer without being pressable, such as a veil behind a
 * dialog that stops clicks reaching the scene, and a hand over it would promise a press
 * that does nothing.
 */
function answersPresses(id, api) {
  const entity = api.getEntity(id)
  return Boolean(entity && api.getType(entity.type)?.entityPress)
}
