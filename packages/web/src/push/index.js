import { handleAsync } from "@inglorious/store/async"

// The adapters whose taps are already wired: an entity created again (a hot
// update, a second store) must not open each push twice.
const tappedAdapters = new WeakSet()

/**
 * The type that asks a device for push notifications and keeps it registered.
 *
 * A device shows its permission dialog only so many times, and a refusal
 * there may be for good. So the type asks in the app's own words first: an
 * entity with `isOpen` the app renders as a prompt, whose yes brings up the
 * system's dialog (`pushAsk`) and whose no (`pushDecline`) sets
 * `isDeclined`, so it never asks again. Keep it between visits with
 * `withStorage(["isDeclined"])` from `@inglorious/store/storage`. Allowed
 * later from the system's settings, pushes still register.
 *
 * The app tells it when there is someone to register for: `pushStart` (at
 * sign-in) checks the permission, registers the device if it is granted, and
 * otherwise opens the prompt; `pushStop` (at sign-out) closes it. Map them
 * onto the app's own events, such as `sessionStart: type.pushStart`.
 *
 * The entity's `permission` is what the device allows, for a preferences page
 * to show beside a button that sends `pushAsk`: `null` until it is known,
 * `"unsupported"` where pushes can't arrive. `pushCheck` reads it again, such
 * as when that page opens: it may have changed in the system's settings.
 *
 * Everything vendor-specific is the `adapter`'s:
 *
 * - `isSupported()`: whether this device can receive pushes at all.
 * - `permission()`: `"granted"`, `"denied"` or `"prompt"`.
 * - `request()`: brings up the system's dialog, resolving to the same. In a
 *   browser it must call `Notification.requestPermission()` before it awaits
 *   anything, since the dialog needs the tap that asked.
 * - `register()`: gets the device's token and stores it for the signed-in
 *   user. Unregistering is the app's to do at sign-out, while the user can
 *   still delete their own token.
 * - `onTap(listener)`, optional: calls `listener(url)` when a push is tapped,
 *   where the system shows them itself (native apps). The type navigates
 *   there with `onTap(url, api)`, by default `#router:navigate`.
 *
 * @param {Object} config
 * @param {Object} config.adapter
 * @param {(url: string, api: Object) => void} [config.onTap]
 *
 * @example
 * const prompt = createPushPrompt({ adapter: fcm })
 * const types = {
 *   PushPrompt: {
 *     ...prompt,
 *     ...template,
 *     sessionStart: prompt.pushStart,
 *     sessionEnd: prompt.pushStop,
 *   },
 * }
 */
export function createPushPrompt({ adapter, onTap = navigate }) {
  return {
    create(entity, _, api) {
      entity.isDeclined ??= false
      entity.isOpen ??= false
      entity.isActive ??= false
      entity.permission ??= null
      if (adapter.onTap && !tappedAdapters.has(adapter)) {
        tappedAdapters.add(adapter)
        adapter.onTap((url) => onTap(url, api))
      }
    },

    pushStart(entity, _, api) {
      entity.isActive = true
      api.notify(`#${entity.id}:pushCheck`)
    },

    pushStop(entity) {
      entity.isActive = false
      entity.isOpen = false
    },

    ...handleAsync("pushCheck", {
      async run() {
        if (!(await adapter.isSupported())) return null
        return adapter.permission()
      },
      success(entity, permission, api) {
        entity.permission = permission ?? "unsupported"
        if (!entity.isActive) return
        if (permission === "granted") {
          api.notify(`#${entity.id}:pushRegister`)
          return
        }
        entity.isOpen = permission === "prompt" && !entity.isDeclined
      },
      error() {},
    }),

    ...handleAsync("pushAsk", {
      start(entity) {
        entity.isOpen = false
      },
      run() {
        return adapter.request()
      },
      success(entity, permission, api) {
        entity.permission = permission
        if (permission === "granted") api.notify(`#${entity.id}:pushRegister`)
      },
      error() {},
    }),

    pushDecline(entity) {
      entity.isDeclined = true
      entity.isOpen = false
    },

    ...handleAsync("pushRegister", {
      run() {
        return adapter.register()
      },
      error() {},
    }),
  }
}

function navigate(url, api) {
  api.notify("#router:navigate", url)
}
