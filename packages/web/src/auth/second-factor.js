import { handleRequest } from "@inglorious/store/async"

const CODE = /^\d{6}$/
const SPACES = /\s/g

/**
 * The type behind the screen that asks for a second factor: the code of an
 * authenticator app, for the parts of an app that a sign-in alone shouldn't
 * open, such as its administration. What they hold is the backend's to refuse
 * until the session has its second factor; the app shows this screen when it
 * does.
 *
 * `load` finds the person's authenticator app, or starts setting one up:
 * `factor` is then `{ id }`, along with `qrCode` (an image's address), `secret`
 * (the same as a text) and `uri` (which opens the app on the same phone) until
 * the first code confirms it. `codeSubmit(code)` takes the code, spaces
 * included, and the entity gets `#id:verified` once the session has its second
 * factor. Give the type a `verified` handler to move on.
 *
 * `status` is `"loading"` while waiting, then `"success"` or `"error"`, and
 * `error` is a key: `"invalidCode"`, `"rateLimited"`, `"network"` or
 * `"unknown"`.
 *
 * The `adapter` talks to the backend: `loadFactor()`, `verifyFactor(id, code)`
 * and `errorCode(error)`. `supabaseSecondFactor` from `@inglorious/supabase` is
 * one.
 *
 * @param {{ adapter: Object }} config
 */
export function createSecondFactor({ adapter }) {
  const options = {
    toError: (error) => adapter.errorCode?.(error) ?? "unknown",
  }

  return {
    create: reset,

    // The next person to sign in has a factor of their own.
    reset,

    ...handleRequest(
      "load",
      {
        run: () => adapter.loadFactor(),
        success(entity, factor) {
          entity.factor = factor
        },
      },
      options,
    ),

    codeSubmit(entity, code, api) {
      const clean = String(code ?? "").replace(SPACES, "")
      if (!CODE.test(clean)) {
        entity.error = "invalidCode"
        return
      }
      api.notify(`#${entity.id}:codeVerify`, {
        id: entity.factor.id,
        code: clean,
      })
    },

    ...handleRequest(
      "codeVerify",
      {
        run: ({ id, code }) => adapter.verifyFactor(id, code),
        success(entity, _, api) {
          reset(entity)
          api.notify(`#${entity.id}:verified`)
        },
      },
      options,
    ),
  }
}

function reset(entity) {
  entity.factor = null
  entity.status = "idle"
  entity.error = null
}
