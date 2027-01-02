import { isCaptchaError } from "../captcha/index.js"
import { isNetworkError } from "../errors/index.js"

const DEFAULT_ERASE_FUNCTION = "erase-account"
const FIRST_RETRY_MS = 500
const MAX_RETRY_MS = 30_000
const RETRY_BACKOFF = 2
const NOW = 0
// An account first signed into this close to its creation is a new one: a
// provider's sign-in creates the account and signs it in at once.
const NEW_ACCOUNT_MS = 60_000
const PASSKEY_EXISTS = "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED"
// What a browser throws for a passkey prompt that was closed or timed out.
const NOT_ALLOWED = "NotAllowedError"
const PROVIDER_NAMES = { microsoft: "azure", linkedin: "linkedin_oidc" }
const OUR_NAMES = Object.fromEntries(
  Object.entries(PROVIDER_NAMES).map(([ours, theirs]) => [theirs, ours]),
)
// Microsoft leaves out the email unless asked for it.
const PROVIDER_SCOPES = { microsoft: "email" }
const DENIED = "access_denied"
// Ways in that Auth's settings list beside the providers.
const NOT_PROVIDERS = new Set(["email", "phone", "anonymous_users"])
// What Supabase Auth answers for a session whose account or session no
// longer exists, as opposed to a network failure.
const GONE_CODES = new Set(["user_not_found", "session_not_found"])
const ERROR_CODES = {
  invalid_credentials: "invalidCredentials",
  email_not_confirmed: "emailNotConfirmed",
  weak_password: "weakPassword",
  otp_expired: "invalidCode",
  otp_disabled: "invalidCode",
  mfa_verification_failed: "invalidCode",
  mfa_challenge_expired: "invalidCode",
  user_already_exists: "accountExists",
  identity_already_exists: "identityExists",
  single_identity_not_deletable: "lastIdentity",
  email_exists: "accountExists",
  email_address_invalid: "invalidEmail",
  insufficient_aal: "secondFactorRequired",
  over_email_send_rate_limit: "rateLimited",
  over_request_rate_limit: "rateLimited",
}

/**
 * The adapter of `createAuth` from `@inglorious/web/auth`, over Supabase
 * Auth. Codes come from the email templates' `{{ .Token }}`: a confirmation
 * code for a new account, a sign-in code, a reset code. Google and Apple sign
 * in with their ID token, any other provider of Supabase Auth with a redirect
 * (`"microsoft"` and `"linkedin"` for its `azure` and `linkedin_oidc`), and
 * passkeys through Supabase's WebAuthn. The same providers link to the
 * signed-in account, with Supabase's manual linking on. Erasing an account
 * calls the Edge Function `eraseFunction`, which `eraseUser` from
 * `@inglorious/supabase/edge` makes short.
 *
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {Object} [options]
 * @param {import("../../types/index.d.ts").Captcha} [options.captcha] For
 *   Supabase Auth's CAPTCHA protection, from `createCaptcha`.
 * @param {string} [options.accountExistsFunction] An Edge Function that
 *   answers `{ exists }` for `{ email }`, to skip straight to the password or
 *   the new account. Without it, the screen asks for the password and offers
 *   to create an account.
 * @param {boolean} [options.codeCreatesAccount] Defaults to `true`: a sign-in
 *   code sent to an unknown email creates the account. `false` leaves that to
 *   sign-up.
 * @param {string} [options.eraseFunction] Defaults to `"erase-account"`.
 * @param {string} [options.appleTokenFunction] An Edge Function that keeps
 *   Apple's token with `saveAppleToken` from `@inglorious/supabase/edge`,
 *   called with `{ code, idToken, redirectUri }` after each sign-in or link
 *   with Apple, so erasing the account can revoke it, as Apple asks, and
 *   revokes it with `revokeAppleTokens` when called with `{ revoke: true }`,
 *   once Apple is disconnected.
 */
export function supabaseAuth(
  client,
  {
    captcha,
    accountExistsFunction,
    codeCreatesAccount = true,
    eraseFunction = DEFAULT_ERASE_FUNCTION,
    appleTokenFunction,
  } = {},
) {
  const auth = client.auth
  const captchaToken = (action) => captcha?.token(action)
  let settingsRequest

  // Auth's public settings, with the anon key: one request for the callers
  // asking at once.
  function authSettings() {
    settingsRequest ??= readSettings().finally(() => {
      settingsRequest = null
    })
    return settingsRequest
  }

  async function readSettings() {
    const send = auth.fetch ?? fetch
    const response = await send(`${auth.url}/settings`, {
      headers: auth.headers,
    })
    if (!response.ok) {
      throw new Error(`Supabase Auth settings: ${response.status}`)
    }
    return response.json()
  }

  async function sendCode(email) {
    await check(
      auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: codeCreatesAccount,
          captchaToken: await captchaToken("sendCode"),
        },
      }),
    )
  }

  async function keepAppleToken(provider, { token, code, redirectUri }) {
    if (provider !== "apple" || !code) return
    await callAppleTokenFunction({ code, idToken: token, redirectUri })
  }

  // Apple's tokens are kept or revoked on the side: the account's sign-in,
  // link or unlink stands either way.
  async function callAppleTokenFunction(body) {
    if (!appleTokenFunction) return
    try {
      await check(client.functions.invoke(appleTokenFunction, { body }))
    } catch {
      // Erasing the account revokes whatever is still kept.
    }
  }

  async function sendResetCode(email) {
    await check(
      auth.resetPasswordForEmail(email, {
        captchaToken: await captchaToken("reset"),
      }),
    )
  }

  return {
    // Reads the session after each event rather than trusting the event's:
    // a late USER_UPDATED can arrive after SIGNED_OUT with the old session.
    // Deferred, since Supabase locks up on auth calls inside the callback.
    onSessionChange(listener) {
      let isStopped = false
      // A session restored at launch is only read from storage: its account
      // may have been erased since, from another device or by a reset
      // backend. Before a session's user is first reported, the server is
      // asked, once per access token (so about once an hour); offline, the
      // session stays.
      let verified
      // A session that can't be read, as when the Keychain or Keystore fails
      // while the app starts, is neither signed in nor out: nothing is
      // reported, and the read is tried again, later each time. A newer
      // event takes over from a pending retry.
      let timer
      let retryMs = FIRST_RETRY_MS

      function schedule(delayMs) {
        clearTimeout(timer)
        timer = setTimeout(report, delayMs)
      }

      async function report() {
        if (isStopped) return
        let user
        try {
          user = await currentUser()
        } catch {
          if (isStopped) return
          schedule(retryMs)
          retryMs = Math.min(retryMs * RETRY_BACKOFF, MAX_RETRY_MS)
          return
        }
        retryMs = FIRST_RETRY_MS
        if (!isStopped) listener(user)
      }

      async function currentUser() {
        // Only a read that throws is retried. An error answered, as for an
        // expired token offline, has no session to report: the next refresh
        // brings it back with its own event.
        const { data: current } = await auth.getSession()
        const user = current.session?.user ?? null
        if (!user) return null
        const token = current.session.access_token
        if (!verified || verified.token !== token) {
          verified = { token, isGone: isGone(auth) }
        }
        if (!(await verified.isGone)) return user
        await auth.signOut({ scope: "local" })
        return null
      }

      const { data } = auth.onAuthStateChange(() => schedule(NOW))
      return () => {
        isStopped = true
        clearTimeout(timer)
        data.subscription.unsubscribe()
      }
    },

    ...(accountExistsFunction && {
      async accountExists(email) {
        const { data, error } = await client.functions.invoke(
          accountExistsFunction,
          { body: { email } },
        )
        if (error) throw error
        return Boolean(data.exists)
      },
    }),

    async signIn(email, password) {
      const { data } = await check(
        auth.signInWithPassword({
          email,
          password,
          options: { captchaToken: await captchaToken("signIn") },
        }),
      )
      return data.user
    },

    async signUp(email, password, data) {
      const result = await check(
        auth.signUp({
          email,
          password,
          options: { data, captchaToken: await captchaToken("signUp") },
        }),
      )
      return result.data.session ? result.data.user : null
    },

    sendCode,

    async verifyCode(email, code, purpose) {
      const { data } = await check(
        auth.verifyOtp({
          email,
          token: code,
          type: purpose === "reset" ? "recovery" : "email",
        }),
      )
      return data.user
    },

    async verifyLink(tokenHash, purpose) {
      const { data } = await check(
        auth.verifyOtp({
          token_hash: tokenHash,
          type: purpose === "reset" ? "recovery" : "email",
        }),
      )
      return data.user
    },

    prepare(action) {
      captcha?.prepare(action)
    },

    async resendCode(email, purpose) {
      if (purpose === "signIn") return sendCode(email)
      if (purpose === "reset") return sendResetCode(email)
      await check(
        auth.resend({
          type: "signup",
          email,
          options: { captchaToken: await captchaToken("resend") },
        }),
      )
    },

    sendResetCode,

    // Apple tells only the app the person's name, once: it goes into the
    // account's metadata, as sign-up's own `full_name` would.
    async signInWithIdToken(provider, credentials) {
      const { token, nonce, accessToken, name } = credentials
      const { data } = await check(
        auth.signInWithIdToken({
          provider,
          token,
          nonce,
          access_token: accessToken,
          options: { captchaToken: await captchaToken("signIn") },
        }),
      )
      let { user } = data
      if (name && !user.user_metadata?.full_name) {
        const updated = await check(
          auth.updateUser({ data: { full_name: name } }),
        )
        user = updated.data.user
      }
      await keepAppleToken(provider, credentials)
      return { user, isNew: isNewAccount(user) }
    },

    async startRedirect(provider, redirectTo, { link = false } = {}) {
      const credentials = {
        provider: PROVIDER_NAMES[provider] ?? provider,
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          scopes: PROVIDER_SCOPES[provider],
        },
      }
      const { data } = await check(
        link
          ? auth.linkIdentity(credentials)
          : auth.signInWithOAuth(credentials),
      )
      return data.url
    },

    // Back in the browser, the client has read the page's address itself.
    async finishRedirect(callbackUrl) {
      if (callbackUrl) await sessionFromUrl(auth, callbackUrl)
      else {
        const { error } = await auth.initialize()
        if (error) {
          unlessDenied({
            error: error.details?.error,
            code: error.details?.code ?? error.code,
            message: error.message,
          })
        }
      }
      const { data } = await check(auth.getSession())
      const user = data.session?.user
      return user ? { user, isNew: isNewAccount(user) } : null
    },

    async enabledProviders() {
      const { external = {} } = await authSettings()
      return Object.keys(external)
        .filter(
          (name) =>
            external[name] &&
            !NOT_PROVIDERS.has(name) &&
            // Our name for another of Supabase's, such as its old LinkedIn.
            !PROVIDER_NAMES[name],
        )
        .map((name) => OUR_NAMES[name] ?? name)
    },

    async passkeysEnabled() {
      const { passkeys_enabled } = await authSettings()
      return Boolean(passkeys_enabled)
    },

    async listIdentities() {
      const { data } = await check(auth.getUserIdentities())
      return data.identities.map((identity) => ({
        id: identity.identity_id,
        provider: OUR_NAMES[identity.provider] ?? identity.provider,
        email: identity.identity_data?.email,
      }))
    },

    async linkIdToken(provider, credentials) {
      const { token, nonce, accessToken } = credentials
      await check(
        auth.linkIdentity({
          provider,
          token,
          nonce,
          access_token: accessToken,
        }),
      )
      await keepAppleToken(provider, credentials)
    },

    async unlinkIdentity(id) {
      const { data } = await check(auth.getUserIdentities())
      const identity = data.identities.find(
        (candidate) => candidate.identity_id === id,
      )
      if (!identity) return
      await check(auth.unlinkIdentity(identity))
      if (identity.provider === "apple") {
        await callAppleTokenFunction({ revoke: true })
      }
    },

    async signInWithPasskey() {
      const { data } = await check(
        auth.signInWithPasskey({
          options: { captchaToken: await captchaToken("signIn") },
        }),
      )
      return data.user
    },

    async addPasskey() {
      await check(auth.registerPasskey())
    },

    async listPasskeys() {
      const { data } = await check(auth.passkey.list())
      return data.map((passkey) => ({
        id: passkey.id,
        name: passkey.friendly_name,
        createdAt: passkey.created_at,
        lastUsedAt: passkey.last_used_at,
      }))
    },

    async removePasskey(id) {
      await check(auth.passkey.delete({ passkeyId: id }))
    },

    async updatePassword(password) {
      const { data } = await check(auth.updateUser({ password }))
      return data.user
    },

    async signOut() {
      await check(auth.signOut())
    },

    async eraseAccount() {
      const { error } = await client.functions.invoke(eraseFunction, {
        method: "POST",
      })
      if (error) throw error
      await auth.signOut({ scope: "local" })
    },

    errorCode,
  }
}

/** What went wrong, as the key `createAuth` knows it by. */
export function errorCode(error) {
  if (isNetworkError(error)) return "network"
  if (isCaptchaError(error)) return "captcha"
  if (error?.code === PASSKEY_EXISTS) return "passkeyExists"
  if (error?.cause?.name === NOT_ALLOWED) return "cancelled"
  return ERROR_CODES[error?.code] ?? "unknown"
}

async function sessionFromUrl(auth, url) {
  const { searchParams, hash } = new URL(url)
  const params = new URLSearchParams(hash.replace(/^#/, ""))
  searchParams.forEach((value, key) => params.set(key, value))
  const error = params.get("error")
  if (error) {
    unlessDenied({
      error,
      code: params.get("error_code"),
      message: params.get("error_description"),
    })
    return
  }
  const code = params.get("code")
  if (code) {
    await check(auth.exchangeCodeForSession(code))
    return
  }
  await check(
    auth.setSession({
      access_token: params.get("access_token"),
      refresh_token: params.get("refresh_token"),
    }),
  )
}

// Saying no to the provider is no error: there is just no session.
function unlessDenied({ error, code, message }) {
  if (error === DENIED) return
  throw Object.assign(new Error(message), { code: code ?? error })
}

function isNewAccount(user) {
  const created = Date.parse(user?.created_at)
  const signedIn = Date.parse(user?.last_sign_in_at)
  return signedIn - created < NEW_ACCOUNT_MS
}

async function check(call) {
  const result = await call
  if (result.error) throw result.error
  return result
}

// Only the server's word counts: a check that fails before it answers, like
// one offline, leaves the session be.
async function isGone(auth) {
  try {
    const { error } = await auth.getUser()
    return GONE_CODES.has(error?.code)
  } catch {
    return false
  }
}
