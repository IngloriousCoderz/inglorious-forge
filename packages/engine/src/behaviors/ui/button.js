import { fsm } from "@inglorious/store/behaviors/state-machine/fsm.js"

/**
 * A button that looks pressed while it is being pressed.
 *
 * It answers a press rather than a click, because a browser says `click` only after the
 * pointer is already up again: a button that pressed on `click` would latch down and
 * stay that way, with nothing left to lift it.
 *
 * It announces that it was pressed the way any state machine does -- through
 * `stateChange` -- so whatever the button is *for* is said elsewhere rather than here:
 * a button knows how it looks, not what it does.
 *
 * While the pointer is over it, `hovered` is true (from `hover()` on the mouse), so it
 * can light up.
 *
 * A finger presses it too, from `entityTouchStart` to `entityTouchEnd`: give it a
 * `touch` collision as well as its `hitbox`, since that is what the touch looks for.
 */
export function button() {
  return fsm({
    default: {
      entityPress: press,
      entityTouchStart: press,
      ...HOVER,
    },

    pressed: {
      ...HOVER,
      entityRelease: release,
      entityTouchEnd(entity, { targetId }) {
        release(entity, targetId)
      },
    },
  })
}

function press(entity, id) {
  if (id !== entity.id) return

  entity.state = "pressed"
}

function release(entity, id) {
  if (id !== entity.id) return

  entity.state = "default"
}

/**
 * What a button is for: notifies its `event`, with its `payload` if it has one, when
 * it is pressed. A behaviour next to `button()`, which only knows how a button looks.
 * The payload lets buttons that differ by one value share an event: a level picker's
 * buttons all notify `levelPlay`, each with its own level.
 *
 * @example
 * ```js
 * types: { Button: [button(), pressable(), { render: renderButton }] }
 * entities: { pause: { type: "Button", event: "pauseToggle", label: "Pause" } }
 * ```
 */
export function pressable() {
  return {
    stateChange(entity, { entityId, to }, api) {
      if (entityId === entity.id && to === "pressed")
        api.notify(entity.event, entity.payload)
    },
  }
}

const HOVER = {
  entityHoverStart(entity, id) {
    if (id === entity.id) entity.hovered = true
  },

  entityHoverEnd(entity, id) {
    if (id === entity.id) entity.hovered = false
  },
}
