import "jsr:@supabase/functions-js@2/edge-runtime.d.ts"

import { STATUS_CODE } from "jsr:@std/http@1/status"
import {
  appleKeyFromEnv,
  currentUser,
  env,
  json,
  revokeAppleTokens,
  saveAppleToken,
  serve,
} from "npm:@inglorious/supabase@^0.13.0/edge"
import { createClient } from "npm:@supabase/supabase-js@2"

// Keeps the refresh token of the caller's Sign in with Apple, which
// erase-account revokes along with the account, or, with `revoke`, revokes it
// once Apple is disconnected from the account.
serve(
  async (req) => {
    const key = appleKeyFromEnv()
    if (!key) {
      return json(
        { error: "No Sign in with Apple key" },
        STATUS_CODE.ServiceUnavailable,
      )
    }

    const db = createClient(
      env("SUPABASE_URL"),
      env("SUPABASE_SERVICE_ROLE_KEY"),
    )
    const user = await currentUser(db, req)
    if (!user) return json({ error: "Not signed in" }, STATUS_CODE.Unauthorized)

    const { code, idToken, redirectUri, revoke } = await req.json()
    if (revoke === true) {
      await revokeAppleTokens(db, user.id, key)
      return json({ revoked: true })
    }

    if (typeof code !== "string" || typeof idToken !== "string") {
      return json(
        { error: "code and idToken required" },
        STATUS_CODE.BadRequest,
      )
    }

    await saveAppleToken(db, user, { code, idToken, redirectUri }, key)
    return json({ saved: true })
  },
  { fallbackError: "saving the Apple token failed" },
)
