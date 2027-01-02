import { describe, expect, it, vi } from "vitest"

import { CaptchaError } from "../captcha/index.js"
import { supabaseAuth } from "./index.js"

const USER = { id: "u1", email: "ada@example.com" }
const EMAIL = "ada@example.com"

function fakeClient() {
  const ok = (data = {}) => vi.fn(async () => ({ data, error: null }))
  return {
    auth: {
      onAuthStateChange: vi.fn(),
      signInWithPassword: ok({ user: USER }),
      signUp: ok({ user: USER, session: null }),
      signInWithOtp: ok(),
      verifyOtp: ok({ user: USER }),
      resend: ok(),
      resetPasswordForEmail: ok(),
      updateUser: ok({ user: USER }),
      signOut: ok(),
      getUser: ok({ user: USER }),
    },
    functions: { invoke: ok({ exists: true }) },
  }
}

describe("supabaseAuth", () => {
  it("reports the current session's user after each event, and stops", async () => {
    const client = fakeClient()
    const unsubscribe = vi.fn()
    let emit
    client.auth.onAuthStateChange.mockImplementation((callback) => {
      emit = callback
      return { data: { subscription: { unsubscribe } } }
    })
    client.auth.getSession = vi
      .fn(async () => ({ data: { session: null } }))
      .mockResolvedValueOnce({ data: { session: { user: USER } } })
      .mockResolvedValueOnce({ data: { session: null } })
    const listener = vi.fn()
    const settle = () => new Promise((resolve) => setTimeout(resolve))

    const stop = supabaseAuth(client).onSessionChange(listener)
    emit("SIGNED_IN", { user: USER })
    await settle()
    emit("USER_UPDATED", { user: USER })
    await settle()
    stop()
    emit("SIGNED_IN", { user: USER })
    await settle()

    expect(listener.mock.calls).toEqual([[USER], [null]])
    expect(unsubscribe).toHaveBeenCalled()
  })

  describe("a session restored at launch", () => {
    async function restore(getUserAnswer) {
      const client = fakeClient()
      let emit
      client.auth.onAuthStateChange.mockImplementation((callback) => {
        emit = callback
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      })
      client.auth.getSession = vi.fn(async () => ({
        data: { session: { user: USER } },
      }))
      client.auth.getUser = vi.fn(async () => getUserAnswer)
      const listener = vi.fn()

      supabaseAuth(client).onSessionChange(listener)
      // supabase-js announces a restored session as SIGNED_IN, then
      // INITIAL_SESSION: neither may report a user that is gone.
      emit("SIGNED_IN", { user: USER })
      emit("INITIAL_SESSION", { user: USER })
      await new Promise((resolve) => setTimeout(resolve))
      await new Promise((resolve) => setTimeout(resolve))
      return { client, listener }
    }

    it("signs out when its account no longer exists", async () => {
      const { client, listener } = await restore({
        data: { user: null },
        error: { code: "user_not_found", status: 403 },
      })

      expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" })
      expect(client.auth.getUser).toHaveBeenCalledTimes(1)
      expect(listener).not.toHaveBeenCalledWith(USER)
      expect(listener).toHaveBeenCalledWith(null)
    })

    it("keeps a valid one", async () => {
      const { client, listener } = await restore({
        data: { user: USER },
        error: null,
      })

      expect(client.auth.signOut).not.toHaveBeenCalled()
      expect(listener).toHaveBeenCalledWith(USER)
    })

    it("keeps it offline, when the server can't answer", async () => {
      const { client, listener } = await restore({
        data: { user: null },
        error: { name: "AuthRetryableFetchError", status: 0 },
      })

      expect(client.auth.signOut).not.toHaveBeenCalled()
      expect(listener).toHaveBeenCalledWith(USER)
    })

    it("keeps it when the check fails before the server answers", async () => {
      const client = fakeClient()
      let emit
      client.auth.onAuthStateChange.mockImplementation((callback) => {
        emit = callback
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      })
      client.auth.getSession = vi.fn(async () => ({
        data: { session: { user: USER, access_token: "t1" } },
      }))
      client.auth.getUser = vi.fn(async () => {
        throw new Error("Failed to get data")
      })
      const listener = vi.fn()

      supabaseAuth(client).onSessionChange(listener)
      emit("INITIAL_SESSION", { user: USER })
      await new Promise((resolve) => setTimeout(resolve))
      await new Promise((resolve) => setTimeout(resolve))

      expect(client.auth.signOut).not.toHaveBeenCalled()
      expect(listener).toHaveBeenCalledWith(USER)
    })
  })

  describe("a session that can't be read", () => {
    function unreadable() {
      const client = fakeClient()
      let emit
      client.auth.onAuthStateChange.mockImplementation((callback) => {
        emit = callback
        return { data: { subscription: { unsubscribe: vi.fn() } } }
      })
      client.auth.getSession = vi
        .fn(async () => ({
          data: { session: { user: USER, access_token: "t1" } },
          error: null,
        }))
        .mockRejectedValueOnce(new Error("Failed to get data"))
        .mockRejectedValueOnce(new Error("Failed to get data"))
      const listener = vi.fn()
      const stop = supabaseAuth(client).onSessionChange(listener)
      return { client, emit, listener, stop }
    }

    it("reports nothing until a later read succeeds", async () => {
      vi.useFakeTimers()
      try {
        const { client, emit, listener } = unreadable()

        emit("INITIAL_SESSION", null)
        await vi.advanceTimersByTimeAsync(0)
        expect(listener).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(500)
        expect(listener).not.toHaveBeenCalled()

        await vi.advanceTimersByTimeAsync(1000)
        expect(client.auth.getSession).toHaveBeenCalledTimes(3)
        expect(client.auth.signOut).not.toHaveBeenCalled()
        expect(listener.mock.calls).toEqual([[USER]])
      } finally {
        vi.useRealTimers()
      }
    })

    it("reports no one, without retrying, for a session it answers with an error", async () => {
      vi.useFakeTimers()
      try {
        const client = fakeClient()
        let emit
        client.auth.onAuthStateChange.mockImplementation((callback) => {
          emit = callback
          return { data: { subscription: { unsubscribe: vi.fn() } } }
        })
        client.auth.getSession = vi.fn(async () => ({
          data: { session: null },
          error: { name: "AuthRetryableFetchError", status: 0 },
        }))
        const listener = vi.fn()
        supabaseAuth(client).onSessionChange(listener)

        emit("INITIAL_SESSION", null)
        await vi.advanceTimersByTimeAsync(60_000)

        expect(client.auth.getSession).toHaveBeenCalledTimes(1)
        expect(client.auth.signOut).not.toHaveBeenCalled()
        expect(listener.mock.calls).toEqual([[null]])
      } finally {
        vi.useRealTimers()
      }
    })

    it("stops retrying once stopped", async () => {
      vi.useFakeTimers()
      try {
        const { client, emit, listener, stop } = unreadable()

        emit("INITIAL_SESSION", null)
        await vi.advanceTimersByTimeAsync(0)
        stop()
        await vi.advanceTimersByTimeAsync(60_000)

        expect(client.auth.getSession).toHaveBeenCalledTimes(1)
        expect(listener).not.toHaveBeenCalled()
      } finally {
        vi.useRealTimers()
      }
    })
  })

  it("passes a CAPTCHA token with every call that sends email or signs in", async () => {
    const client = fakeClient()
    const captcha = { token: vi.fn(async (action) => `token-${action}`) }
    const auth = supabaseAuth(client, { captcha })

    await auth.signIn(EMAIL, "pw")
    await auth.sendCode(EMAIL)

    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: EMAIL,
      password: "pw",
      options: { captchaToken: "token-signIn" },
    })
    expect(client.auth.signInWithOtp).toHaveBeenCalledWith({
      email: EMAIL,
      options: { shouldCreateUser: true, captchaToken: "token-sendCode" },
    })
  })

  it("sends sign-in codes that create no account when told", async () => {
    const client = fakeClient()
    const auth = supabaseAuth(client, { codeCreatesAccount: false })

    await auth.sendCode(EMAIL)
    await auth.resendCode(EMAIL, "signIn")

    expect(client.auth.signInWithOtp).toHaveBeenCalledTimes(2)
    expect(client.auth.signInWithOtp).toHaveBeenLastCalledWith({
      email: EMAIL,
      options: { shouldCreateUser: false, captchaToken: undefined },
    })
  })

  it("signs up, signed in only when no confirmation is needed", async () => {
    const client = fakeClient()
    const auth = supabaseAuth(client)

    expect(await auth.signUp(EMAIL, "pw", { name: "Ada" })).toBeNull()
    expect(client.auth.signUp).toHaveBeenCalledWith({
      email: EMAIL,
      password: "pw",
      options: { data: { name: "Ada" }, captchaToken: undefined },
    })

    client.auth.signUp = vi.fn(async () => ({
      data: { user: USER, session: {} },
      error: null,
    }))
    expect(await auth.signUp(EMAIL, "pw")).toEqual(USER)
  })

  it("verifies each kind of code", async () => {
    const client = fakeClient()
    const auth = supabaseAuth(client)

    await auth.verifyCode(EMAIL, "123456", "signUp")
    await auth.verifyCode(EMAIL, "123456", "reset")

    expect(client.auth.verifyOtp.mock.calls).toEqual([
      [{ email: EMAIL, token: "123456", type: "email" }],
      [{ email: EMAIL, token: "123456", type: "recovery" }],
    ])
  })

  it("sends each kind of code again", async () => {
    const client = fakeClient()
    const auth = supabaseAuth(client)

    await auth.resendCode(EMAIL, "signUp")
    await auth.resendCode(EMAIL, "signIn")
    await auth.resendCode(EMAIL, "reset")

    expect(client.auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: EMAIL,
      options: { captchaToken: undefined },
    })
    expect(client.auth.signInWithOtp).toHaveBeenCalled()
    expect(client.auth.resetPasswordForEmail).toHaveBeenCalledWith(EMAIL, {
      captchaToken: undefined,
    })
  })

  it("asks an Edge Function whether an account exists, when given one", async () => {
    const client = fakeClient()

    expect(supabaseAuth(client).accountExists).toBeUndefined()
    const auth = supabaseAuth(client, { accountExistsFunction: "check-email" })

    expect(await auth.accountExists(EMAIL)).toBe(true)
    expect(client.functions.invoke).toHaveBeenCalledWith("check-email", {
      body: { email: EMAIL },
    })
  })

  it("erases the account through its Edge Function, then signs out here", async () => {
    const client = fakeClient()

    await supabaseAuth(client).eraseAccount()

    expect(client.functions.invoke).toHaveBeenCalledWith("erase-account", {
      method: "POST",
    })
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: "local" })
  })

  it("keeps the session when erasing fails", async () => {
    const client = fakeClient()
    client.functions.invoke = vi.fn(async () => ({
      data: null,
      error: new Error("down"),
    }))

    await expect(supabaseAuth(client).eraseAccount()).rejects.toThrow("down")
    expect(client.auth.signOut).not.toHaveBeenCalled()
  })

  it("throws Supabase's errors and names them", async () => {
    const client = fakeClient()
    const refused = Object.assign(new Error("no"), {
      code: "invalid_credentials",
    })
    client.auth.signInWithPassword = vi.fn(async () => ({
      data: {},
      error: refused,
    }))
    const auth = supabaseAuth(client)

    await expect(auth.signIn(EMAIL, "pw")).rejects.toBe(refused)
    expect(auth.errorCode(refused)).toBe("invalidCredentials")
    expect(auth.errorCode({ code: "otp_expired" })).toBe("invalidCode")
    expect(auth.errorCode({ code: "captcha_failed" })).toBe("captcha")
    expect(auth.errorCode(new CaptchaError("timeout"))).toBe("captcha")
    expect(auth.errorCode({ name: "AuthRetryableFetchError" })).toBe("network")
    expect(auth.errorCode({ code: "mystery" })).toBe("unknown")
  })

  it("names a change that wants the second factor first", () => {
    const auth = supabaseAuth(fakeClient())

    expect(auth.errorCode({ code: "insufficient_aal" })).toBe(
      "secondFactorRequired",
    )
  })

  it("names the passkey's errors, and a closed prompt", () => {
    const auth = supabaseAuth(fakeClient())

    expect(
      auth.errorCode({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" }),
    ).toBe("passkeyExists")
    expect(
      auth.errorCode({
        code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY",
        cause: { name: "NotAllowedError" },
      }),
    ).toBe("cancelled")
  })

  it("signs in with a provider's ID token, telling a new account apart", async () => {
    const client = fakeClient()
    const captcha = { token: vi.fn(async (action) => `token-${action}`) }
    const created = "2026-12-01T10:00:00Z"
    const newUser = { ...USER, created_at: created, last_sign_in_at: created }
    const oldUser = {
      ...USER,
      created_at: created,
      last_sign_in_at: "2026-12-20T10:00:00Z",
    }
    client.auth.signInWithIdToken = vi
      .fn()
      .mockResolvedValueOnce({ data: { user: newUser }, error: null })
      .mockResolvedValueOnce({ data: { user: oldUser }, error: null })
    const auth = supabaseAuth(client, { captcha })

    const first = await auth.signInWithIdToken("google", {
      token: "id",
      nonce: "raw",
      accessToken: "access",
    })
    const second = await auth.signInWithIdToken("apple", { token: "id" })

    expect(client.auth.signInWithIdToken).toHaveBeenCalledWith({
      provider: "google",
      token: "id",
      nonce: "raw",
      access_token: "access",
      options: { captchaToken: "token-signIn" },
    })
    expect(first).toEqual({ user: newUser, isNew: true })
    expect(second).toEqual({ user: oldUser, isNew: false })
  })

  it("keeps the name Apple gives the app, unless the account has one", async () => {
    const client = fakeClient()
    const named = { ...USER, user_metadata: { full_name: "Ada Lovelace" } }
    client.auth.signInWithIdToken = vi
      .fn()
      .mockResolvedValueOnce({ data: { user: USER }, error: null })
      .mockResolvedValueOnce({ data: { user: named }, error: null })
    client.auth.updateUser = vi.fn(async () => ({
      data: { user: named },
      error: null,
    }))
    const auth = supabaseAuth(client)

    const first = await auth.signInWithIdToken("apple", {
      token: "id",
      name: "Ada Lovelace",
    })
    await auth.signInWithIdToken("apple", { token: "id", name: "Ada L." })

    expect(client.auth.updateUser).toHaveBeenCalledTimes(1)
    expect(client.auth.updateUser).toHaveBeenCalledWith({
      data: { full_name: "Ada Lovelace" },
    })
    expect(first.user).toEqual(named)
  })

  it("starts a redirect with Supabase's name for the provider", async () => {
    const client = fakeClient()
    client.auth.signInWithOAuth = vi.fn(async () => ({
      data: { url: "https://auth.example.com/authorize" },
      error: null,
    }))
    const auth = supabaseAuth(client)

    const url = await auth.startRedirect("microsoft", "app.example://auth")
    await auth.startRedirect("facebook", "http://localhost:5173/")

    expect(url).toBe("https://auth.example.com/authorize")
    expect(client.auth.signInWithOAuth).toHaveBeenNthCalledWith(1, {
      provider: "azure",
      options: {
        redirectTo: "app.example://auth",
        skipBrowserRedirect: true,
        scopes: "email",
      },
    })
    expect(client.auth.signInWithOAuth).toHaveBeenNthCalledWith(2, {
      provider: "facebook",
      options: {
        redirectTo: "http://localhost:5173/",
        skipBrowserRedirect: true,
        scopes: undefined,
      },
    })
  })

  it("finishes a redirect from the address it came back to", async () => {
    const client = fakeClient()
    const user = {
      ...USER,
      created_at: "2026-12-01T10:00:00Z",
      last_sign_in_at: "2026-12-01T10:00:00Z",
    }
    client.auth.setSession = vi.fn(async () => ({ data: {}, error: null }))
    client.auth.exchangeCodeForSession = vi.fn(async () => ({
      data: {},
      error: null,
    }))
    client.auth.getSession = vi.fn(async () => ({
      data: { session: { user } },
      error: null,
    }))
    const auth = supabaseAuth(client)

    const signIn = await auth.finishRedirect(
      "app.example://auth#access_token=a&refresh_token=r",
    )
    await auth.finishRedirect("app.example://auth?code=c")

    expect(client.auth.setSession).toHaveBeenCalledWith({
      access_token: "a",
      refresh_token: "r",
    })
    expect(client.auth.exchangeCodeForSession).toHaveBeenCalledWith("c")
    expect(signIn).toEqual({ user, isNew: true })
  })

  it("finishes a redirect with nothing when the provider was refused", async () => {
    const client = fakeClient()
    client.auth.getSession = vi.fn(async () => ({
      data: { session: null },
      error: null,
    }))
    client.auth.initialize = vi.fn(async () => ({
      error: { message: "denied", details: { error: "access_denied" } },
    }))
    const auth = supabaseAuth(client)

    expect(
      await auth.finishRedirect("app.example://auth?error=access_denied"),
    ).toBeNull()
    expect(await auth.finishRedirect()).toBeNull()
    await expect(
      auth.finishRedirect("app.example://auth#error=server_error"),
    ).rejects.toMatchObject({ code: "server_error" })
  })

  it("lists, links and unlinks the account's ways in", async () => {
    const client = fakeClient()
    const identities = [
      { identity_id: "i1", provider: "email", identity_data: { email: EMAIL } },
      { identity_id: "i2", provider: "azure", identity_data: { email: EMAIL } },
    ]
    client.auth.getUserIdentities = vi.fn(async () => ({
      data: { identities },
      error: null,
    }))
    client.auth.linkIdentity = vi.fn(async () => ({
      data: { url: "https://auth.example.com/link" },
      error: null,
    }))
    client.auth.unlinkIdentity = vi.fn(async () => ({ data: {}, error: null }))
    const auth = supabaseAuth(client)

    expect(await auth.listIdentities()).toEqual([
      { id: "i1", provider: "email", email: EMAIL },
      { id: "i2", provider: "microsoft", email: EMAIL },
    ])
    expect(
      await auth.startRedirect("linkedin", "app.example://auth", {
        link: true,
      }),
    ).toBe("https://auth.example.com/link")
    expect(client.auth.linkIdentity).toHaveBeenLastCalledWith({
      provider: "linkedin_oidc",
      options: {
        redirectTo: "app.example://auth",
        skipBrowserRedirect: true,
        scopes: undefined,
      },
    })
    await auth.linkIdToken("google", { token: "id", nonce: "raw" })
    expect(client.auth.linkIdentity).toHaveBeenLastCalledWith({
      provider: "google",
      token: "id",
      nonce: "raw",
      access_token: undefined,
    })
    await auth.unlinkIdentity("i2")
    expect(client.auth.unlinkIdentity).toHaveBeenCalledWith(identities[1])
  })

  it("names a provider's account that is already another's way in", async () => {
    const client = fakeClient()
    const auth = supabaseAuth(client)

    await expect(
      auth.finishRedirect(
        "app.example://auth#error=server_error&error_code=identity_already_exists",
      ),
    ).rejects.toMatchObject({ code: "identity_already_exists" })
    expect(auth.errorCode({ code: "identity_already_exists" })).toBe(
      "identityExists",
    )
    expect(auth.errorCode({ code: "single_identity_not_deletable" })).toBe(
      "lastIdentity",
    )
  })

  it("signs in with a passkey, and adds one", async () => {
    const client = fakeClient()
    client.auth.signInWithPasskey = vi.fn(async () => ({
      data: { user: USER, session: {} },
      error: null,
    }))
    client.auth.registerPasskey = vi.fn(async () => ({ data: {}, error: null }))
    const auth = supabaseAuth(client)

    expect(await auth.signInWithPasskey()).toEqual(USER)
    await auth.addPasskey()

    expect(client.auth.registerPasskey).toHaveBeenCalled()
  })

  it("lists the account's passkeys and removes one", async () => {
    const client = fakeClient()
    client.auth.passkey = {
      list: vi.fn(async () => ({
        data: [
          {
            id: "p1",
            friendly_name: "iPhone",
            created_at: "2026-12-22T10:00:00Z",
            last_used_at: "2026-12-23T09:00:00Z",
          },
        ],
        error: null,
      })),
      delete: vi.fn(async () => ({ data: null, error: null })),
    }
    const auth = supabaseAuth(client)

    expect(await auth.listPasskeys()).toEqual([
      {
        id: "p1",
        name: "iPhone",
        createdAt: "2026-12-22T10:00:00Z",
        lastUsedAt: "2026-12-23T09:00:00Z",
      },
    ])
    await auth.removePasskey("p1")
    expect(client.auth.passkey.delete).toHaveBeenCalledWith({ passkeyId: "p1" })
  })

  it("throws when the passkey can't be added", async () => {
    const client = fakeClient()
    const refused = { code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED" }
    client.auth.registerPasskey = vi.fn(async () => ({
      data: null,
      error: refused,
    }))

    await expect(supabaseAuth(client).addPasskey()).rejects.toBe(refused)
  })

  it("signs in with the link of an email", async () => {
    const client = fakeClient()

    expect(await supabaseAuth(client).verifyLink("hash", "signUp")).toEqual(
      USER,
    )
    expect(client.auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash",
      type: "email",
    })
  })

  it("starts the CAPTCHA of the next step early", () => {
    const captcha = { prepare: vi.fn(), token: vi.fn() }

    supabaseAuth(fakeClient(), { captcha }).prepare("signUp")
    supabaseAuth(fakeClient()).prepare("signIn")

    expect(captcha.prepare).toHaveBeenCalledWith("signUp")
  })

  describe("the providers turned on", () => {
    function settings(answer) {
      const client = fakeClient()
      client.auth.url = "https://ref.supabase.co/auth/v1"
      client.auth.headers = { apikey: "anon" }
      client.auth.fetch = vi.fn(async () => answer)
      return client
    }

    it("reads Auth's settings, in our names, without the other ways in", async () => {
      const client = settings({
        ok: true,
        json: async () => ({
          external: {
            email: true,
            phone: false,
            anonymous_users: true,
            linkedin: true,
            google: true,
            apple: false,
            azure: true,
            linkedin_oidc: true,
          },
        }),
      })

      const enabled = await supabaseAuth(client).enabledProviders()

      expect(enabled).toEqual(["google", "microsoft", "linkedin"])
      expect(client.auth.fetch).toHaveBeenCalledWith(
        "https://ref.supabase.co/auth/v1/settings",
        { headers: { apikey: "anon" } },
      )
    })

    it("reads whether passkeys are on from the same request", async () => {
      const client = settings({
        ok: true,
        json: async () => ({ external: {}, passkeys_enabled: false }),
      })
      const adapter = supabaseAuth(client)

      const [, isOn] = await Promise.all([
        adapter.enabledProviders(),
        adapter.passkeysEnabled(),
      ])

      expect(isOn).toBe(false)
      expect(client.auth.fetch).toHaveBeenCalledTimes(1)
    })

    it("fails when Auth doesn't answer", async () => {
      const client = settings({ ok: false, status: 503 })

      await expect(supabaseAuth(client).enabledProviders()).rejects.toThrow(
        "503",
      )
    })
  })

  describe("Apple's token", () => {
    function signedIn() {
      const client = fakeClient()
      client.auth.signInWithIdToken = vi.fn(async () => ({
        data: { user: { ...USER, user_metadata: { full_name: "Ada" } } },
        error: null,
      }))
      client.auth.linkIdentity = vi.fn(async () => ({ data: {}, error: null }))
      return client
    }
    const APPLE = {
      token: "id-token",
      code: "code",
      redirectUri: "https://app.example.com",
    }

    it("goes to the function after signing in or linking with Apple", async () => {
      const client = signedIn()
      const adapter = supabaseAuth(client, {
        appleTokenFunction: "apple-token",
      })

      await adapter.signInWithIdToken("apple", APPLE)
      await adapter.linkIdToken("apple", APPLE)

      expect(client.functions.invoke.mock.calls).toEqual([
        [
          "apple-token",
          {
            body: {
              code: "code",
              idToken: "id-token",
              redirectUri: "https://app.example.com",
            },
          },
        ],
        [
          "apple-token",
          {
            body: {
              code: "code",
              idToken: "id-token",
              redirectUri: "https://app.example.com",
            },
          },
        ],
      ])
    })

    it("asks the function to revoke it once Apple is disconnected", async () => {
      const client = signedIn()
      const identities = [
        { identity_id: "i1", provider: "google" },
        { identity_id: "i2", provider: "apple" },
      ]
      client.auth.getUserIdentities = vi.fn(async () => ({
        data: { identities },
        error: null,
      }))
      client.auth.unlinkIdentity = vi.fn(async () => ({
        data: {},
        error: null,
      }))
      client.functions.invoke = vi.fn(async () => ({
        data: null,
        error: new Error("down"),
      }))
      const adapter = supabaseAuth(client, {
        appleTokenFunction: "apple-token",
      })

      await adapter.unlinkIdentity("i1")
      await adapter.unlinkIdentity("i2")

      expect(client.auth.unlinkIdentity).toHaveBeenCalledTimes(2)
      expect(client.functions.invoke.mock.calls).toEqual([
        ["apple-token", { body: { revoke: true } }],
      ])
    })

    it("signs in even when the function fails, and only with it and Apple", async () => {
      const client = signedIn()
      client.functions.invoke = vi.fn(async () => ({
        data: null,
        error: new Error("down"),
      }))

      const signIn = await supabaseAuth(client, {
        appleTokenFunction: "apple-token",
      }).signInWithIdToken("apple", APPLE)
      await supabaseAuth(client).signInWithIdToken("apple", APPLE)
      await supabaseAuth(client, {
        appleTokenFunction: "apple-token",
      }).signInWithIdToken("google", { token: "id-token" })

      expect(signIn.user.id).toBe(USER.id)
      expect(client.functions.invoke).toHaveBeenCalledTimes(1)
    })
  })
})
