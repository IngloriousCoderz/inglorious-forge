import { errorCode } from "../auth/index.js"

const AUTHENTICATOR_APP = "totp"

/**
 * The adapter of `createSecondFactor` from `@inglorious/web/auth`, over
 * Supabase Auth's authenticator apps. Verifying a code raises the session to
 * `aal2`, which a policy or a function reads from `auth.jwt() ->> 'aal'`.
 *
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {{ issuer?: string }} [options] `issuer` is the name the authenticator
 *   app shows, by default the project's Site URL.
 */
export function supabaseSecondFactor(client, { issuer } = {}) {
  const { mfa } = client.auth

  return {
    async loadFactor() {
      const { all } = await check(mfa.listFactors())
      const apps = all.filter(
        ({ factor_type }) => factor_type === AUTHENTICATOR_APP,
      )
      const ready = apps.find(({ status }) => status === "verified")
      if (ready) return { id: ready.id }

      // Supabase shows a secret only once: a set-up left halfway starts over.
      for (const { id } of apps) await check(mfa.unenroll({ factorId: id }))
      const { id, totp } = await check(
        mfa.enroll({ factorType: AUTHENTICATOR_APP, issuer }),
      )
      return { id, qrCode: totp.qr_code, secret: totp.secret, uri: totp.uri }
    },

    async verifyFactor(id, code) {
      await check(mfa.challengeAndVerify({ factorId: id, code }))
    },

    errorCode,
  }
}

async function check(request) {
  const { data, error } = await request
  if (error) throw error
  return data
}
