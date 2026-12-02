const FIRST_FINGER = 0

/**
 * Dragging across the scene, the same with a mouse and with a finger: a press on
 * the scene (not on an entity: see `scenePress` and `sceneTouchStart`) starts a
 * drag, moving draws it, letting go ends it. Only the first finger drags, so a
 * second one resting on the screen does nothing.
 *
 * The entity keeps `pointer`, where the pointer is (null once a finger lifts, since
 * there is then no pointer at all, while a mouse stays where it was), and `dragging`.
 * Each move while dragging calls the type's `sceneDrag(entity, { from, to }, api)`,
 * in the same event, so whatever it adds up is there for the next turn: a brush
 * stroke, a pan, a line drawn. A game that should not drag at the moment (paused,
 * say) returns early there. Moving the mouse without pressing only moves `pointer`,
 * for a cursor of the game's own. Put it after the type's own behaviors, so it wraps
 * them.
 *
 * @returns {Function} The behavior.
 */
export function sceneDrag() {
  return (type) => {
    function start(entity, position, api) {
      entity.pointer = position
      entity.dragging = true
      type.sceneDragStart?.(entity, position, api)
    }

    function move(entity, position, api) {
      const from = entity.pointer
      entity.pointer = position
      if (!entity.dragging || !from) return
      type.sceneDrag?.(entity, { from, to: position }, api)
    }

    function end(entity, api) {
      if (!entity.dragging) return
      entity.dragging = false
      type.sceneDragEnd?.(entity, entity.pointer, api)
    }

    return {
      create(entity, payload, api) {
        type.create?.(entity, payload, api)
        entity.pointer ??= null
        entity.dragging ??= false
      },

      scenePress(entity, position, api) {
        type.scenePress?.(entity, position, api)
        start(entity, position, api)
      },

      mouseMove(entity, position, api) {
        type.mouseMove?.(entity, position, api)
        move(entity, position, api)
      },

      mouseUp(entity, position, api) {
        type.mouseUp?.(entity, position, api)
        end(entity, api)
      },

      sceneTouchStart(entity, position, api) {
        type.sceneTouchStart?.(entity, position, api)
        start(entity, position, api)
      },

      touchMove(entity, touch, api) {
        type.touchMove?.(entity, touch, api)
        if (touch.index === FIRST_FINGER) move(entity, touch.position, api)
      },

      touchEnd(entity, touch, api) {
        type.touchEnd?.(entity, touch, api)
        if (touch.index !== FIRST_FINGER) return
        end(entity, api)
        entity.pointer = null
      },
    }
  }
}
