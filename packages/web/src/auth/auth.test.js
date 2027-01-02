import { createStore } from "@inglorious/store"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createAuth } from "./index.js"

const USER = { id: "u1", email: "ada@example.com" }
const EMAIL = "ada@example.com"
const PASSWORD = "correct horse"
const CODE = "123456"

let adapter

beforeEach(() => {
  adapter = {
    onSessionChange: vi.fn(() => () => {}),
    signIn: vi.fn(async () => USER),
    signUp: vi.fn(async () => null),
    sendCode: vi.fn(async () => {}),
    verifyCode: vi.fn(async () => USER),
    verifyLink: vi.fn(async () => USER),
    resendCode: vi.fn(async () => {}),
    sendResetCode: vi.fn(async () => {}),
    updatePassword: vi.fn(async () => USER),
    signOut: vi.fn(async () => {}),
    eraseAccount: vi.fn(async () => {}),
    errorCode: (error) => error.code ?? "unknown",
  }
})

// Records each sign-in, as an app's own `signedIn` handler would.
const recordSignIns = {
  signedIn(entity, { user, isNew }) {
    entity.signIns = [...(entity.signIns ?? []), { id: user.id, isNew }]
  },
}

function storeWith(options = {}) {
  return createStore({
    types: { Auth: [createAuth({ adapter, ...options }), recordSignIns] },
    entities: { auth: { type: "Auth" } },
  })
}

async function send(store, event, payload) {
  store.notify(`#auth:${event}`, payload)
  await settle()
}

function settle() {
  return new Promise((resolve) => setTimeout(resolve))
}

const auth = (store) => store.getEntity("auth")

function rejecting(code) {
  return vi.fn(async () => {
    throw Object.assign(new Error(code), { code })
  })
}

describe("createAuth", () => {
  it("starts signed out, asking for the email, until the session is known", async () => {
    const store = storeWith()

    expect(auth(store)).toMatchObject({
      user: null,
      isReady: false,
      step: "email",
      methods: ["password"],
    })

    await send(store, "sessionChange", USER)
    expect(auth(store)).toMatchObject({ user: USER, isReady: true })
  })

  it("refuses an email that isn't one", async () => {
    const store = storeWith()

    await send(store, "emailSubmit", "ada")

    expect(auth(store)).toMatchObject({ step: "email", error: "invalidEmail" })
  })

  it("signs in with a password", async () => {
    const store = storeWith()

    await send(store, "emailSubmit", " Ada@Example.com ")
    expect(auth(store)).toMatchObject({ step: "password", email: EMAIL })

    await send(store, "signInSubmit", PASSWORD)

    expect(adapter.signIn).toHaveBeenCalledWith(EMAIL, PASSWORD)
    expect(auth(store)).toMatchObject({ user: USER, step: "email", email: "" })
  })

  it("asks for a new account when the backend knows no such email", async () => {
    adapter.accountExists = vi.fn(async () => false)
    const store = storeWith()

    await send(store, "emailSubmit", EMAIL)

    expect(auth(store).step).toBe("signUp")
  })

  it("says why a sign-in failed, and stops waiting", async () => {
    adapter.signIn = rejecting("invalidCredentials")
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)

    await send(store, "signInSubmit", "wrong")

    expect(auth(store)).toMatchObject({
      status: "error",
      error: "invalidCredentials",
      step: "password",
    })
  })

  it("asks for the confirmation code of an account not confirmed yet", async () => {
    adapter.signIn = rejecting("emailNotConfirmed")
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)

    await send(store, "signInSubmit", PASSWORD)

    expect(auth(store)).toMatchObject({
      step: "code",
      codeFor: "signUp",
      error: null,
    })
  })

  it("creates an account and confirms it with a code", async () => {
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)
    await send(store, "signUpShow")

    await send(store, "signUpSubmit", { password: "short" })
    expect(auth(store).error).toBe("weakPassword")

    await send(store, "signUpSubmit", {
      password: PASSWORD,
      data: { name: "Ada" },
    })
    expect(adapter.signUp).toHaveBeenCalledWith(EMAIL, PASSWORD, {
      name: "Ada",
    })
    expect(auth(store)).toMatchObject({ step: "code", codeFor: "signUp" })

    await send(store, "codeSubmit", "12")
    expect(auth(store).error).toBe("invalidCode")

    await send(store, "codeSubmit", ` ${CODE} `)
    expect(adapter.verifyCode).toHaveBeenCalledWith(EMAIL, CODE, "signUp")
    expect(auth(store).user).toEqual(USER)
  })

  it("shows the password as text until the step starts over", async () => {
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)
    expect(auth(store).isPasswordVisible).toBe(false)

    await send(store, "passwordVisibilityChange", true)
    expect(auth(store).isPasswordVisible).toBe(true)

    await send(store, "back")
    expect(auth(store).isPasswordVisible).toBe(false)
  })

  it("signs in at once when the backend needs no confirmation", async () => {
    adapter.signUp = vi.fn(async () => USER)
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)
    await send(store, "signUpShow")

    await send(store, "signUpSubmit", { password: PASSWORD })

    expect(auth(store).user).toEqual(USER)
  })

  it("signs in with a code alone", async () => {
    const store = storeWith({ methods: ["code"] })

    await send(store, "emailSubmit", EMAIL)
    expect(adapter.sendCode).toHaveBeenCalledWith(EMAIL)
    expect(auth(store)).toMatchObject({ step: "code", codeFor: "signIn" })

    await send(store, "codeResend")
    expect(adapter.resendCode).toHaveBeenCalledWith(EMAIL, "signIn")
    expect(auth(store).isCodeResent).toBe(true)

    await send(store, "codeSubmit", CODE)
    expect(adapter.verifyCode).toHaveBeenCalledWith(EMAIL, CODE, "signIn")
    expect(auth(store).user).toEqual(USER)
  })

  it("offers a code instead of the password when both are on", async () => {
    const store = storeWith({ methods: ["password", "code"] })
    await send(store, "emailSubmit", EMAIL)

    await send(store, "codeRequest")

    expect(auth(store)).toMatchObject({ step: "code", codeFor: "signIn" })
  })

  it("resets a forgotten password with a code", async () => {
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)

    await send(store, "resetRequest")
    expect(adapter.sendResetCode).toHaveBeenCalledWith(EMAIL)
    expect(auth(store)).toMatchObject({ step: "reset", codeFor: "reset" })

    await send(store, "resetSubmit", { code: CODE, password: "short" })
    expect(auth(store).error).toBe("weakPassword")

    await send(store, "resetSubmit", { code: CODE, password: PASSWORD })
    expect(adapter.verifyCode).toHaveBeenCalledWith(EMAIL, CODE, "reset")
    expect(adapter.updatePassword).toHaveBeenCalledWith(PASSWORD)
    expect(auth(store).user).toEqual(USER)
  })

  it("goes back to the email, keeping it", async () => {
    const store = storeWith()
    await send(store, "emailSubmit", EMAIL)

    await send(store, "back")

    expect(auth(store)).toMatchObject({ step: "email", email: EMAIL })
  })

  it("signs out", async () => {
    const store = storeWith()
    await send(store, "sessionChange", USER)

    await send(store, "signOut")

    expect(adapter.signOut).toHaveBeenCalled()
    expect(auth(store).user).toBeNull()
  })

  it("erases the account once asked and confirmed", async () => {
    const store = storeWith()
    await send(store, "sessionChange", USER)

    await send(store, "accountEraseAsk")
    expect(auth(store).isEraseAsked).toBe(true)
    await send(store, "accountEraseCancel")
    expect(auth(store).isEraseAsked).toBe(false)

    await send(store, "accountErase")
    expect(adapter.eraseAccount).toHaveBeenCalled()
    expect(auth(store)).toMatchObject({ user: null, isEraseAsked: false })
  })

  it("keeps the account when erasing fails, and says so", async () => {
    adapter.eraseAccount = rejecting("network")
    const store = storeWith()
    await send(store, "sessionChange", USER)

    await send(store, "accountErase")

    expect(auth(store)).toMatchObject({ user: USER, error: "network" })
  })
})

describe("createAuth with the code first", () => {
  const options = { methods: ["password", "code"], isCodeFirst: true }

  it("sends a code to any email, without asking whether it has an account", async () => {
    adapter.accountExists = vi.fn(async () => false)
    const store = storeWith(options)

    await send(store, "emailSubmit", EMAIL)

    expect(adapter.accountExists).not.toHaveBeenCalled()
    expect(adapter.sendCode).toHaveBeenCalledWith(EMAIL)
    expect(auth(store)).toMatchObject({ step: "code", codeFor: "signIn" })
  })

  it("moves on to the password, with the same email", async () => {
    const store = storeWith(options)
    await send(store, "emailSubmit", EMAIL)

    await send(store, "signInShow")
    await send(store, "signInSubmit", PASSWORD)

    expect(adapter.signIn).toHaveBeenCalledWith(EMAIL, PASSWORD)
  })

  it("asks for the password when codes aren't offered", async () => {
    const store = storeWith({ isCodeFirst: true })

    await send(store, "emailSubmit", EMAIL)

    expect(auth(store).step).toBe("password")
  })
})

describe("createAuth signing in", () => {
  it("tells the app who signed in, and whether the account is new", async () => {
    const store = storeWith({ methods: ["password", "code"] })
    await send(store, "emailSubmit", EMAIL)
    await send(store, "signInSubmit", PASSWORD)
    await send(store, "emailSubmit", EMAIL)
    await send(store, "signUpShow")
    await send(store, "signUpSubmit", { password: PASSWORD })
    await send(store, "codeSubmit", CODE)

    expect(auth(store).signIns).toEqual([
      { id: USER.id, isNew: false },
      { id: USER.id, isNew: true },
    ])
  })

  it("signs in with the link of a confirmation email", async () => {
    const store = storeWith()

    await send(store, "linkSubmit", { tokenHash: "hash" })

    expect(adapter.verifyLink).toHaveBeenCalledWith("hash", "signUp")
    expect(auth(store)).toMatchObject({
      user: USER,
      signIns: [{ id: USER.id, isNew: true }],
    })
  })

  it("prepares the next step as soon as it is known", async () => {
    adapter.prepare = vi.fn()
    adapter.accountExists = vi.fn(async () => false)
    const store = storeWith()

    await send(store, "emailSubmit", EMAIL)

    expect(adapter.prepare).toHaveBeenCalledWith("signUp")
  })
})

describe("the session", () => {
  it("follows the backend's from creation to destruction", () => {
    let listener
    const stop = vi.fn()
    adapter.onSessionChange = (callback) => {
      listener = callback
      return stop
    }
    const store = createStore({
      types: { Auth: createAuth({ adapter }) },
      entities: { auth: { type: "Auth" } },
    })

    listener(USER)
    expect(store.getEntity("auth")).toMatchObject({ user: USER, isReady: true })

    store.notify("remove", "auth")
    expect(stop).toHaveBeenCalled()
  })
})

describe("Google and Apple", () => {
  let plugin

  beforeEach(() => {
    plugin = {
      initialize: vi.fn(async () => {}),
      login: vi.fn(async () => ({
        result: { idToken: "id-token", accessToken: { token: "access" } },
      })),
    }
    adapter.signInWithIdToken = vi.fn(async () => ({ user: USER, isNew: true }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const socialLogin = () => ({
    plugin,
    google: { webClientId: "web" },
    apple: { clientId: "service" },
  })

  it("starts the plugin with the providers offered", () => {
    storeWith({ methods: ["google"], socialLogin: socialLogin() })

    expect(plugin.initialize).toHaveBeenCalledWith({
      google: { webClientId: "web" },
    })
  })

  it("starts Apple in the apps without the web's redirect", () => {
    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      getPlatform: () => "ios",
      isPluginAvailable: () => true,
    })

    storeWith({
      methods: ["apple"],
      socialLogin: {
        plugin,
        apple: { clientId: "service", redirectUrl: "https://example.com" },
      },
    })

    expect(plugin.initialize).toHaveBeenCalledWith({
      apple: { clientId: "service", redirectUrl: undefined },
    })
  })

  it("starts only Google in the Android app", () => {
    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      getPlatform: () => "android",
      isPluginAvailable: () => true,
    })

    storeWith({ methods: ["google", "apple"], socialLogin: socialLogin() })

    expect(plugin.initialize).toHaveBeenCalledWith({
      google: { webClientId: "web" },
    })
  })

  it("hands the provider's ID token over with a nonce the token signs", async () => {
    const store = storeWith({
      methods: ["google", "apple"],
      socialLogin: socialLogin(),
    })

    await signInWith(store, "google")

    const { options } = plugin.login.mock.calls[0][0]
    const [provider, credentials] = adapter.signInWithIdToken.mock.calls[0]
    expect(provider).toBe("google")
    expect(credentials).toMatchObject({
      token: "id-token",
      accessToken: "access",
    })
    expect(options.nonce).toBe(await sha256(credentials.nonce))
    expect(auth(store)).toMatchObject({
      user: USER,
      signIns: [{ id: USER.id, isNew: true }],
    })
  })

  it("starts the plugin again when its first start failed", async () => {
    plugin.initialize = vi
      .fn()
      .mockRejectedValueOnce(new Error("blocked"))
      .mockResolvedValue()
    const store = storeWith({ methods: ["google"], socialLogin: socialLogin() })

    await signInWith(store, "google")
    await signInWith(store, "google")

    expect(plugin.initialize).toHaveBeenCalledTimes(2)
    expect(auth(store).user).toEqual(USER)
  })

  it("signs in with Google though Apple's script is blocked", async () => {
    plugin.initialize = vi.fn(async ({ apple }) => {
      if (apple) throw new Error("blocked")
    })
    const store = storeWith({
      methods: ["google", "apple"],
      socialLogin: socialLogin(),
    })

    await signInWith(store, "google")

    expect(auth(store)).toMatchObject({ user: USER, error: null })
  })

  it("starts the providers one at a time in a browser", async () => {
    let finish
    plugin.initialize = vi.fn(
      () => new Promise((resolve) => (finish = resolve)),
    )
    storeWith({ methods: ["google", "apple"], socialLogin: socialLogin() })
    await Promise.resolve()

    expect(plugin.initialize.mock.calls).toEqual([
      [{ google: { webClientId: "web" } }],
    ])

    finish()
    await vi.waitFor(() =>
      expect(plugin.initialize).toHaveBeenLastCalledWith({
        apple: { clientId: "service" },
      }),
    )
  })

  it("opens the prompt within the tap, as Safari asks, each with its nonce", async () => {
    const store = storeWith({ methods: ["google"], socialLogin: socialLogin() })
    const nonces = []
    for (let count = 0; count < 2; count++) {
      await new Promise((resolve) => setTimeout(resolve, 20))
      plugin.login.mockClear()

      store.notify("#auth:providerSignIn", "google")

      expect(plugin.login).toHaveBeenCalledOnce()
      nonces.push(plugin.login.mock.calls[0][0].options.nonce)
      await vi.waitFor(() => expect(auth(store).status).not.toBe("loading"))
    }
    expect(nonces[0]).not.toBe(nonces[1])
  })

  it("asks Apple for the email and name, without its access token", async () => {
    const store = storeWith({ methods: ["apple"], socialLogin: socialLogin() })

    await signInWith(store, "apple")

    expect(plugin.login.mock.calls[0][0]).toMatchObject({
      provider: "apple",
      options: { scopes: ["email", "name"] },
    })
    expect(adapter.signInWithIdToken.mock.calls[0][1].accessToken).toBe(
      undefined,
    )
  })

  it("hands over Apple's code and the page it was issued for", async () => {
    vi.stubGlobal("location", { href: "https://app.example.com/login" })
    const store = storeWith({ methods: ["apple"], socialLogin: socialLogin() })

    await signInWith(store, "apple")

    expect(adapter.signInWithIdToken.mock.calls[0][1]).toMatchObject({
      code: "access",
      redirectUri: "https://app.example.com/login",
    })
    vi.unstubAllGlobals()
  })

  it("hands over the name Apple tells the app on the first sign-in", async () => {
    plugin.login = vi.fn(async () => ({
      result: {
        idToken: "id-token",
        profile: { givenName: "Ada", familyName: "Lovelace" },
      },
    }))
    const store = storeWith({ methods: ["apple"], socialLogin: socialLogin() })

    await signInWith(store, "apple")

    expect(adapter.signInWithIdToken.mock.calls[0][1].name).toBe("Ada Lovelace")
  })

  it("stays put when the person closes the provider's prompt", async () => {
    plugin.login = rejecting("USER_CANCELLED")
    const store = storeWith({ methods: ["google"], socialLogin: socialLogin() })

    await signInWith(store, "google")

    expect(adapter.signInWithIdToken).not.toHaveBeenCalled()
    expect(auth(store)).toMatchObject({
      user: null,
      status: "idle",
      error: null,
    })
  })

  it("offers neither without the plugin, nor Apple in an Android app", () => {
    expect(
      auth(storeWith({ methods: ["password", "google"] })).methods,
    ).toEqual(["password"])

    vi.stubGlobal("Capacitor", {
      getPlatform: () => "android",
      isPluginAvailable: () => true,
    })
    try {
      const store = storeWith({
        methods: ["google", "apple"],
        socialLogin: socialLogin(),
      })
      expect(auth(store).methods).toEqual(["google"])
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("the providers the backend has on", () => {
  const plugin = { initialize: vi.fn(async () => {}), login: vi.fn() }
  const socialLogin = (options = {}) => ({
    plugin,
    google: { webClientId: "web" },
    apple: { clientId: "service" },
    ...options,
  })

  beforeEach(() => {
    adapter.startRedirect = vi.fn(async () => "https://provider.example")
    adapter.finishRedirect = vi.fn(async () => null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("shows the providers once the backend says they are on", async () => {
    adapter.enabledProviders = vi.fn(async () => ["google", "github"])
    const store = storeWith({
      methods: ["password", "google", "apple", "github", "discord"],
      socialLogin: socialLogin(),
    })

    expect(auth(store).methods).toEqual(["password"])
    await settle()
    expect(auth(store).methods).toEqual(["password", "google", "github"])
  })

  it("keeps the providers hidden when the backend can't be asked", async () => {
    adapter.enabledProviders = rejecting("network")
    const store = storeWith({
      methods: ["code", "microsoft"],
      socialLogin: socialLogin(),
    })

    await settle()

    expect(auth(store).methods).toEqual(["code"])
  })

  it("offers passkeys once the backend says they are on", async () => {
    vi.stubGlobal("PublicKeyCredential", function PublicKeyCredential() {})
    vi.stubGlobal("navigator", { credentials: { get() {} } })
    adapter.passkeysEnabled = vi.fn(async () => true)
    const store = storeWith({ methods: ["password", "passkey"] })

    expect(auth(store).methods).toEqual(["password"])
    await settle()
    expect(auth(store).methods).toEqual(["password", "passkey"])
  })

  it("leaves passkeys out when the backend has them off", async () => {
    adapter.enabledProviders = vi.fn(async () => ["google"])
    vi.stubGlobal("PublicKeyCredential", function PublicKeyCredential() {})
    vi.stubGlobal("navigator", { credentials: { get() {} } })
    adapter.passkeysEnabled = vi.fn(async () => false)
    const store = storeWith({
      methods: ["password", "google", "passkey"],
      socialLogin: socialLogin(),
    })

    await settle()

    expect(auth(store).methods).toEqual(["password", "google"])
  })

  it("leaves out Google and Apple without a client ID", () => {
    const store = storeWith({
      methods: ["password", "google", "apple"],
      socialLogin: socialLogin({ google: { webClientId: undefined } }),
    })

    expect(auth(store).methods).toEqual(["password", "apple"])
  })

  it("shows the others in an iOS app only along with Apple", async () => {
    vi.stubGlobal("Capacitor", {
      getPlatform: () => "ios",
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
    })
    adapter.enabledProviders = vi.fn(async () => ["google", "microsoft"])
    const store = storeWith({
      methods: ["password", "google", "apple", "microsoft"],
      socialLogin: { ...socialLogin(), callbackScheme: "com.example.app" },
    })

    await settle()

    expect(auth(store).methods).toEqual(["password"])
  })
})

describe("passkeys", () => {
  beforeEach(() => {
    adapter.signInWithPasskey = vi.fn(async () => USER)
    adapter.addPasskey = vi.fn(async () => {})
  })

  it("signs in with one", async () => {
    const store = storeWith({ methods: ["password", "passkey"] })

    await send(store, "passkeySignIn")

    expect(auth(store)).toMatchObject({
      user: USER,
      signIns: [{ id: USER.id, isNew: false }],
    })
  })

  it("adds one to the account", async () => {
    const store = storeWith({ methods: ["password", "passkey"] })

    await send(store, "passkeyAdd")

    expect(adapter.addPasskey).toHaveBeenCalled()
    expect(auth(store).isPasskeyAdded).toBe(true)
  })

  it("lists the account's passkeys after adding one, and removes one", async () => {
    const PASSKEY = { id: "p1", createdAt: "2026-12-22T10:00:00Z" }
    let passkeys = []
    adapter.addPasskey = vi.fn(async () => {
      passkeys = [PASSKEY]
    })
    adapter.listPasskeys = vi.fn(async () => passkeys)
    adapter.removePasskey = vi.fn(async (id) => {
      passkeys = passkeys.filter((passkey) => passkey.id !== id)
    })
    const store = storeWith({ methods: ["password", "passkey"] })

    await send(store, "passkeyAdd")
    expect(auth(store).passkeys).toEqual([PASSKEY])

    await send(store, "passkeyRemove", "p1")
    expect(adapter.removePasskey).toHaveBeenCalledWith("p1")
    expect(auth(store).passkeys).toEqual([])
  })

  it("keeps the ways in when the passkeys can't be read", async () => {
    adapter.listIdentities = vi.fn(async () => [
      { id: "i1", provider: "email" },
    ])
    adapter.listPasskeys = rejecting("network")
    const store = storeWith({ methods: ["password", "passkey"] })

    await send(store, "passkeyAdd")

    expect(auth(store)).toMatchObject({
      identities: [{ id: "i1", provider: "email" }],
      passkeys: [],
    })
  })

  it("stays put when the person closes the prompt, and says why else", async () => {
    adapter.signInWithPasskey = rejecting("cancelled")
    adapter.addPasskey = rejecting("passkeyExists")
    const store = storeWith({ methods: ["password", "passkey"] })

    await send(store, "passkeySignIn")
    expect(auth(store)).toMatchObject({ status: "idle", error: null })

    await send(store, "passkeyAdd")
    expect(auth(store)).toMatchObject({
      status: "error",
      error: "passkeyExists",
      isPasskeyAdded: false,
    })
  })

  it.each([
    ["passkeyAdd", "addPasskey"],
    ["passkeyRemove", "removePasskey"],
  ])("tells when %s wants the second factor first", async (event, method) => {
    adapter[method] = rejecting("secondFactorRequired")
    const secondFactorRequired = vi.fn()
    const store = createStore({
      types: {
        Auth: [
          createAuth({ adapter, methods: ["password", "passkey"] }),
          { secondFactorRequired },
        ],
      },
      entities: { auth: { type: "Auth" } },
    })

    await send(store, event, "p1")

    expect(secondFactorRequired).toHaveBeenCalledOnce()
    expect(auth(store)).toMatchObject({
      status: "error",
      error: "secondFactorRequired",
    })

    adapter[method] = rejecting("network")
    await send(store, event, "p1")
    expect(secondFactorRequired).toHaveBeenCalledOnce()
  })

  it("is offered where WebAuthn is, or with the plugin in a native app", async () => {
    const methods = ["password", "passkey"]
    expect(auth(storeWith({ methods })).methods).toEqual(["password"])

    vi.stubGlobal("PublicKeyCredential", function PublicKeyCredential() {})
    vi.stubGlobal("navigator", { credentials: { get() {} } })
    try {
      expect(auth(storeWith({ methods })).methods).toEqual(methods)
    } finally {
      vi.unstubAllGlobals()
    }

    const plugin = { autoShimWebAuthn: vi.fn(async () => {}) }
    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
    })
    try {
      const store = storeWith({ methods, passkey: { plugin } })
      expect(auth(store).methods).toEqual(methods)
      expect(plugin.autoShimWebAuthn).toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("providers that sign in with a redirect", () => {
  const PROVIDER_URL = "https://auth.example.com/authorize"
  let storage

  beforeEach(() => {
    storage = new Map()
    vi.stubGlobal("sessionStorage", {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    })
    vi.stubGlobal("location", {
      href: "http://localhost:5173/sign-in",
      assign: vi.fn(),
    })
    adapter.startRedirect = vi.fn(async () => PROVIDER_URL)
    adapter.finishRedirect = vi.fn(async () => ({ user: USER, isNew: true }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("leaves the page for the provider, and finishes once back", async () => {
    const methods = ["code", "microsoft"]
    const leaving = storeWith({ methods })

    await send(leaving, "providerSignIn", "microsoft")

    expect(adapter.startRedirect).toHaveBeenCalledWith(
      "microsoft",
      "http://localhost:5173/sign-in",
      { link: false },
    )
    expect(location.assign).toHaveBeenCalledWith(PROVIDER_URL)
    expect(adapter.finishRedirect).not.toHaveBeenCalled()

    const back = storeWith({ methods })
    await settle()

    expect(adapter.finishRedirect).toHaveBeenCalledWith()
    expect(auth(back)).toMatchObject({
      user: USER,
      signIns: [{ id: USER.id, isNew: true }],
    })

    storeWith({ methods })
    await settle()
    expect(adapter.finishRedirect).toHaveBeenCalledTimes(1)
  })

  it("opens the system browser in a native app, which comes back to the app", async () => {
    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
    })
    const plugin = {
      initialize: vi.fn(async () => {}),
      openAuthSession: vi.fn(async () => ({
        callbackURL: "app.example://auth#access_token=a",
      })),
    }
    const store = storeWith({
      methods: ["facebook"],
      socialLogin: { plugin, callbackScheme: "app.example" },
    })

    await send(store, "providerSignIn", "facebook")

    expect(adapter.startRedirect).toHaveBeenCalledWith(
      "facebook",
      "app.example://auth",
      { link: false },
    )
    expect(plugin.openAuthSession).toHaveBeenCalledWith({
      url: PROVIDER_URL,
      callbackURLScheme: "app.example",
    })
    expect(adapter.finishRedirect).toHaveBeenCalledWith(
      "app.example://auth#access_token=a",
    )
    expect(auth(store).user).toEqual(USER)
  })

  it("stays put when the person closes the system browser", async () => {
    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
    })
    const plugin = { openAuthSession: rejecting("USER_CANCELLED") }
    const store = storeWith({
      methods: ["linkedin"],
      socialLogin: { plugin, callbackScheme: "app.example" },
    })

    await send(store, "providerSignIn", "linkedin")

    expect(adapter.finishRedirect).not.toHaveBeenCalled()
    expect(auth(store)).toMatchObject({ status: "idle", error: null })
  })

  it("is offered with an adapter that redirects, and a scheme in a native app", () => {
    const methods = ["code", "microsoft"]
    expect(auth(storeWith({ methods })).methods).toEqual(methods)

    vi.stubGlobal("Capacitor", {
      isNativePlatform: () => true,
      isPluginAvailable: () => true,
    })
    expect(auth(storeWith({ methods })).methods).toEqual(["code"])

    delete adapter.startRedirect
    vi.unstubAllGlobals()
    expect(auth(storeWith({ methods })).methods).toEqual(["code"])
  })

  it("leaves out what an app built without its plugin can't do", () => {
    vi.stubGlobal("Capacitor", {
      getPlatform: () => "ios",
      isNativePlatform: () => true,
      isPluginAvailable: () => false,
    })
    vi.stubGlobal("PublicKeyCredential", function PublicKeyCredential() {})
    try {
      const plugin = { autoShimWebAuthn: vi.fn(async () => {}) }
      const store = storeWith({
        methods: ["code", "google", "apple", "microsoft", "passkey"],
        socialLogin: {
          plugin: { initialize: vi.fn(async () => {}) },
          google: { webClientId: "web" },
          apple: { clientId: "service" },
          callbackScheme: "app.example",
        },
        passkey: { plugin },
      })

      expect(auth(store).methods).toEqual(["code"])
      expect(plugin.autoShimWebAuthn).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe("linking ways in to the account", () => {
  const GOOGLE = { id: "i2", provider: "google", email: EMAIL }
  const EMAIL_IDENTITY = { id: "i1", provider: "email", email: EMAIL }
  let identities
  let storage
  let plugin

  beforeEach(() => {
    identities = [EMAIL_IDENTITY]
    adapter.listIdentities = vi.fn(async () => identities)
    adapter.linkIdToken = vi.fn(async () => {
      identities = [EMAIL_IDENTITY, GOOGLE]
    })
    adapter.unlinkIdentity = vi.fn(async (id) => {
      identities = identities.filter((identity) => identity.id !== id)
    })
    adapter.startRedirect = vi.fn(async () => "https://auth.example.com/link")
    adapter.finishRedirect = vi.fn(async () => ({ user: USER, isNew: false }))
    plugin = {
      initialize: vi.fn(async () => {}),
      login: vi.fn(async () => ({ result: { idToken: "id-token" } })),
    }
    storage = new Map()
    vi.stubGlobal("sessionStorage", {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    })
    vi.stubGlobal("location", {
      href: "http://localhost:5173/profile",
      assign: vi.fn(),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const signedInStore = async (methods) => {
    let report
    adapter.onSessionChange = (listener) => {
      report = listener
      return () => {}
    }
    const store = storeWith({
      methods,
      socialLogin: { plugin, google: { webClientId: "web" } },
    })
    report(USER)
    await settle()
    return store
  }

  it("lists the account's ways in once someone is signed in", async () => {
    const store = await signedInStore(["password", "google"])

    expect(auth(store).identities).toEqual([EMAIL_IDENTITY])
  })

  it("links Google with its ID token, and unlinks it", async () => {
    const store = await signedInStore(["password", "google"])

    store.notify("#auth:identityLink", "google")
    await vi.waitFor(() => expect(auth(store).identities).toHaveLength(2))
    expect(adapter.linkIdToken.mock.calls[0]).toMatchObject([
      "google",
      { token: "id-token" },
    ])

    await send(store, "identityUnlink", "i2")
    expect(adapter.unlinkIdentity).toHaveBeenCalledWith("i2")
    expect(auth(store).identities).toEqual([EMAIL_IDENTITY])
  })

  it("leaves the page to link a provider, and lists it once back", async () => {
    const methods = ["password", "microsoft"]
    const leaving = await signedInStore(methods)

    await send(leaving, "identityLink", "microsoft")
    expect(adapter.startRedirect).toHaveBeenCalledWith(
      "microsoft",
      "http://localhost:5173/profile",
      { link: true },
    )
    expect(location.assign).toHaveBeenCalledWith(
      "https://auth.example.com/link",
    )

    identities = [EMAIL_IDENTITY, { id: "i3", provider: "microsoft" }]
    const back = await signedInStore(methods)
    await settle()

    expect(adapter.finishRedirect).toHaveBeenCalledWith()
    expect(auth(back).identities).toHaveLength(2)
    expect(auth(back).signIns).toBeUndefined()
  })

  it("says so when the provider's account belongs to someone else", async () => {
    adapter.linkIdToken = rejecting("identityExists")
    const store = await signedInStore(["password", "google"])

    store.notify("#auth:identityLink", "google")
    await vi.waitFor(() => expect(auth(store).status).toBe("error"))
    expect(auth(store).error).toBe("identityExists")
  })

  it("forgets the ways in on signing out", async () => {
    const store = await signedInStore(["password", "google"])

    await send(store, "signOut")

    expect(auth(store).identities).toEqual([])
  })
})

// Hashing the nonce takes longer than a tick.
async function signInWith(store, provider) {
  store.notify("#auth:providerSignIn", provider)
  await vi.waitFor(() => expect(auth(store).status).not.toBe("loading"))
}

async function sha256(text) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  )
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")
}
