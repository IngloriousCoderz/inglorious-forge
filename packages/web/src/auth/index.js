import { handleRequest } from "@inglorious/store/async"

import { isNative } from "../app/index.js"

export { createSecondFactor } from "./second-factor.js"

const DEFAULT_METHODS = ["password"]
const DEFAULT_MIN_PASSWORD_LENGTH = 8
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CODE = /^\d{6,10}$/
const PROVIDERS = ["google", "apple"]
const OWN_METHODS = ["password", "code", "passkey"]
const ALWAYS_ON = ["password", "code"]
const SOCIAL_LOGIN_PLUGIN = "SocialLogin"
const PASSKEY_PLUGIN = "CapacitorPasskey"
const CLIENT_ID_KEYS = ["webClientId", "iOSClientId", "clientId"]
const REDIRECT_KEY = "inglorious-auth-redirect"
const CALLBACK_HOST = "auth"
const SIGN_IN = "signIn"
const LINK = "link"
const APPLE_SCOPES = ["email", "name"]
const NONCE_BYTES = 32
const HEX = 16
const BYTE_HEX_LENGTH = 2
const CANCELLED = "cancelled"
const SECOND_FACTOR_REQUIRED = "secondFactorRequired"
const USER_CANCELLED = "USER_CANCELLED"

/**
 * The type behind a sign-in screen: it walks from the email to a password, a
 * new account or a code sent by email, and holds the signed-in `user`. Codes
 * work everywhere, a native app included, since nobody has to open a link.
 *
 * `methods` lists what the screen offers: `"password"` (sign in, create an
 * account, confirm it with a code, reset a forgotten password), `"code"`
 * (sign in with a code sent by email, creating the account on first use),
 * `"google"` and `"apple"` (through `socialLogin`, creating the account on
 * first use), `"passkey"` (sign in with a passkey added to the account once
 * signed in), and any other provider the backend signs in with a redirect,
 * such as `"microsoft"`, `"facebook"`, `"linkedin"`, `"github"` or
 * `"discord"`. The entity's `methods` keeps those this device can use:
 * Apple's sign-in isn't offered in an Android app, Google and Apple need a
 * client ID in their `socialLogin` options, passkeys need WebAuthn in a
 * browser and `passkey.plugin` in a native app, and a redirect in a native
 * app needs `socialLogin.callbackScheme`. In a native app, a plugin counts
 * only when the app was built with it: a build from before, running newer
 * code from a live update, leaves its methods out. With the adapter's
 * `enabledProviders` and `passkeysEnabled`, providers and passkeys show once
 * the backend says they are on, so turning one off there hides its button. In an iOS app that offers Apple, the other providers show
 * only along with it, as the App Store asks.
 *
 * `socialLogin` is `{ plugin, google, apple, callbackScheme }`: `SocialLogin`
 * from `@capgo/capacitor-social-login`, in a native app and in the browser,
 * and the options of its `initialize` for each provider. It hands over the
 * provider's ID token, with a nonce, to the adapter's `signInWithIdToken`,
 * and the person's name, which Apple tells the app on the first sign-in only,
 * and never puts in its token. Apple's also come with its authorization
 * `code` and, on the web, the `redirectUri` it was given, for the backend to
 * keep a token it can revoke when the account is erased.
 * The other providers go through the adapter's `startRedirect` and
 * `finishRedirect`: in a browser, the page leaves for the provider and comes
 * back, and the entity created on its return finishes signing in; in a native
 * app, the plugin opens the system browser, which comes back to
 * `<callbackScheme>://auth`, a URL scheme the app registers.
 * `passkey` is `{ plugin }`: `CapacitorPasskey` from `@capgo/capacitor-passkey`,
 * which gives a native app the browser's WebAuthn.
 *
 * With `isCodeFirst`, and both `"password"` and `"code"`, the email leads to a
 * code rather than a password, for people who may have no password yet, such as
 * those an invite brings. `signInShow` moves on to the password.
 *
 * The entity's `step` says what to ask for: `"email"`, `"password"`,
 * `"signUp"`, `"code"` or `"reset"`. `status` is `"loading"` while waiting,
 * then `"success"` or `"error"`, and `error` is a key: `"invalidEmail"`,
 * `"invalidCode"`, `"weakPassword"`, `"invalidCredentials"`,
 * `"accountExists"`, `"passkeyExists"`, `"identityExists"` (the provider's
 * account is another one's way in), `"lastIdentity"`,
 * `"secondFactorRequired"` (the account has a second factor, which this session
 * must pass first, as for its passkeys), `"rateLimited"`,
 * `"captcha"`, `"network"` or `"unknown"`. Closing Google's,
 * Apple's or the passkey's prompt is no error.
 *
 * Whoever signs in, by password, code, link, password reset, provider or
 * passkey, the entity gets `#id:signedIn` with `{ user, isNew }`, `isNew` for
 * an account just created. Give the type a `signedIn` handler to move on, such
 * as to an onboarding for new accounts.
 *
 * When the backend wants the account's second factor first, the entity gets
 * `#id:secondFactorRequired` along with the error of that name: give the type a
 * handler that loads the screen of `createSecondFactor`. The session it renews
 * clears the error, and the person tries again.
 *
 * Once someone is signed in, the entity's `identities` lists the account's
 * ways in, as `{ id, provider, email }`, and its `passkeys` the account's
 * passkeys, as `{ id, name, createdAt, lastUsedAt }`. `identityLink(provider)`
 * adds a provider to the account, as its sign-in would, the page leaving for
 * it and coming back in a browser, and `identityUnlink(id)` removes one.
 * `passkeyAdd` adds a passkey from this device and `passkeyRemove(id)`
 * removes one.
 *
 * `linkSubmit({ tokenHash, purpose })` signs in with the link of an email
 * instead of its code, for a page the link opens.
 *
 * The entity's `user` follows the backend's session from the moment the entity
 * is created: signed in or out, from this tab or another, and when a saved
 * session is restored at launch, which sets `isReady`.
 *
 * The `adapter` talks to the backend: `onSessionChange`, `signIn`, `signUp`,
 * `sendCode`, `verifyCode`, `verifyLink`, `resendCode`, `sendResetCode`,
 * `updatePassword`, `signOut`, `eraseAccount`, `errorCode`, and optionally
 * `accountExists`, which skips straight to the password or the new account,
 * `prepare(action)`, called as soon as the next step is known, such as
 * to solve a CAPTCHA before the person submits, `signInWithIdToken` for Google
 * and Apple, `startRedirect(provider, redirectTo, { link })` and
 * `finishRedirect` for the other providers, `signInWithPasskey`,
 * `addPasskey`, `listPasskeys` and `removePasskey` for passkeys,
 * `listIdentities`, `linkIdToken` and `unlinkIdentity` for linking,
 * `enabledProviders`, resolving to the names of the providers the backend has
 * on, and `passkeysEnabled`, resolving to whether it has passkeys on.
 * `supabaseAuth` from `@inglorious/supabase` is one.
 *
 * @param {Object} config
 * @param {Object} config.adapter
 * @param {string[]} [config.methods]
 * @param {boolean} [config.isCodeFirst] Defaults to `false`.
 * @param {number} [config.minPasswordLength] Defaults to 8.
 * @param {{ plugin: Object, google?: Object, apple?: Object, callbackScheme?: string }} [config.socialLogin]
 * @param {{ plugin: Object }} [config.passkey]
 *
 * @example
 * const types = { Auth: [createAuth({ adapter: supabaseAuth(supabase) }), screen] }
 */
export function createAuth({
  adapter,
  methods = DEFAULT_METHODS,
  isCodeFirst = false,
  minPasswordLength = DEFAULT_MIN_PASSWORD_LENGTH,
  socialLogin,
  passkey,
}) {
  const hasPassword = methods.includes("password")
  const hasCode = methods.includes("code")
  const sessions = new Map()
  const hasSocialLogin =
    Boolean(socialLogin?.plugin) &&
    (!isNative() || hasNativePlugin(SOCIAL_LOGIN_PLUGIN))
  const providers = PROVIDERS.filter(
    (provider) =>
      methods.includes(provider) &&
      hasSocialLogin &&
      CLIENT_ID_KEYS.some((key) => socialLogin[provider]?.[key]) &&
      !(provider === "apple" && platform() === "android"),
  )
  const nativePasskey =
    isNative() && hasNativePlugin(PASSKEY_PLUGIN) ? passkey?.plugin : null
  const starts = new Map()
  const started = new Set()
  let lastStart = null
  let nextNonce = null
  let passkeyReady

  return {
    create(entity, _, api) {
      entity.user ??= null
      entity.isReady ??= false
      entity.identities ??= []
      entity.passkeys ??= []
      entity.methods = offered(knownBeforeAsking())
      reset(entity)
      startPlugins()
      findEnabled(entity, api)
      const purpose = backFromRedirect()
      if (purpose === LINK) api.notify(`#${entity.id}:linkFinish`)
      else if (purpose) api.notify(`#${entity.id}:redirectFinish`)

      if (!adapter.onSessionChange) return
      const { id } = entity
      sessions.get(id)?.()
      sessions.set(
        id,
        adapter.onSessionChange((user) =>
          api.notify(`#${id}:sessionChange`, user),
        ),
      )
    },

    providersFound(entity, enabled) {
      entity.methods = offered(enabled)
    },

    destroy(entity) {
      sessions.get(entity.id)?.()
      sessions.delete(entity.id)
    },

    sessionChange(entity, user, api) {
      const isSomeoneElse = user?.id !== entity.user?.id
      entity.user = user ?? null
      entity.isReady = true
      if (!user) forgetWaysIn(entity)
      if (user) reset(entity)
      if (user && isSomeoneElse) loadIdentities(entity, api)
    },

    emailSubmit(entity, email, api) {
      const clean = String(email ?? "")
        .trim()
        .toLowerCase()
      entity.email = clean
      if (!EMAIL.test(clean)) {
        entity.error = "invalidEmail"
        return
      }
      entity.error = null
      if (hasPassword && !(isCodeFirst && hasCode)) {
        api.notify(`#${entity.id}:emailCheck`, clean)
        return
      }
      api.notify(`#${entity.id}:codeSend`, clean)
    },

    ...request("emailCheck", {
      async run(email) {
        const exists = adapter.accountExists
          ? await adapter.accountExists(email)
          : true
        adapter.prepare?.(exists ? "signIn" : "signUp")
        return exists
      },
      success(entity, exists) {
        entity.step = exists ? "password" : "signUp"
      },
    }),

    signUpShow(entity) {
      entity.step = "signUp"
      entity.error = null
    },

    signInShow(entity) {
      entity.step = "password"
      entity.error = null
    },

    back(entity) {
      reset(entity, entity.email)
    },

    passwordVisibilityChange(entity, isVisible) {
      entity.isPasswordVisible = Boolean(isVisible)
    },

    signInSubmit(entity, password, api) {
      api.notify(`#${entity.id}:signIn`, { email: entity.email, password })
    },

    ...request("signIn", {
      run: ({ email, password }) => adapter.signIn(email, password),
      success(entity, user, api) {
        signedIn(entity, { user, isNew: false }, api)
      },
      error(entity, code) {
        if (code !== "emailNotConfirmed") return
        entity.error = null
        showCode(entity, "signUp")
      },
    }),

    signUpSubmit(entity, { password, data } = {}, api) {
      if (String(password ?? "").length < minPasswordLength) {
        entity.error = "weakPassword"
        return
      }
      api.notify(`#${entity.id}:signUp`, {
        email: entity.email,
        password,
        data,
      })
    },

    ...request("signUp", {
      run: ({ email, password, data }) => adapter.signUp(email, password, data),
      success(entity, user, api) {
        if (user) {
          signedIn(entity, { user, isNew: true }, api)
          return
        }
        showCode(entity, "signUp")
      },
    }),

    codeRequest(entity, _, api) {
      if (!hasCode) return
      api.notify(`#${entity.id}:codeSend`, entity.email)
    },

    ...request("codeSend", {
      run: (email) => adapter.sendCode(email),
      success(entity) {
        showCode(entity, "signIn")
      },
    }),

    codeSubmit(entity, code, api) {
      const clean = String(code ?? "").trim()
      if (!CODE.test(clean)) {
        entity.error = "invalidCode"
        return
      }
      api.notify(`#${entity.id}:codeVerify`, {
        email: entity.email,
        code: clean,
        purpose: entity.codeFor,
      })
    },

    ...request("codeVerify", {
      run: ({ email, code, purpose }) =>
        adapter.verifyCode(email, code, purpose),
      success(entity, user, api) {
        signedIn(entity, { user, isNew: entity.codeFor === "signUp" }, api)
      },
    }),

    linkSubmit(entity, { tokenHash, purpose = "signUp" } = {}, api) {
      api.notify(`#${entity.id}:linkVerify`, { tokenHash, purpose })
    },

    ...request("linkVerify", {
      async run({ tokenHash, purpose }) {
        const user = await adapter.verifyLink(tokenHash, purpose)
        return { user, isNew: purpose === "signUp" }
      },
      success(entity, signIn, api) {
        signedIn(entity, signIn, api)
      },
    }),

    codeResend(entity, _, api) {
      api.notify(`#${entity.id}:resend`, {
        email: entity.email,
        purpose: entity.codeFor,
      })
    },

    ...request("resend", {
      run: ({ email, purpose }) => adapter.resendCode(email, purpose),
      success(entity) {
        entity.isCodeResent = true
      },
    }),

    resetRequest(entity, _, api) {
      if (!hasPassword) return
      api.notify(`#${entity.id}:resetSend`, entity.email)
    },

    ...request("resetSend", {
      run: (email) => adapter.sendResetCode(email),
      success(entity) {
        entity.step = "reset"
        entity.codeFor = "reset"
        entity.isCodeResent = false
      },
    }),

    resetSubmit(entity, { code, password } = {}, api) {
      const clean = String(code ?? "").trim()
      if (!CODE.test(clean)) {
        entity.error = "invalidCode"
        return
      }
      if (String(password ?? "").length < minPasswordLength) {
        entity.error = "weakPassword"
        return
      }
      api.notify(`#${entity.id}:passwordReset`, {
        email: entity.email,
        code: clean,
        password,
      })
    },

    ...request("passwordReset", {
      async run({ email, code, password }) {
        await adapter.verifyCode(email, code, "reset")
        return adapter.updatePassword(password)
      },
      success(entity, user, api) {
        signedIn(entity, { user, isNew: false }, api)
      },
    }),

    ...request("providerSignIn", {
      async run(provider) {
        if (!PROVIDERS.includes(provider)) return redirect(provider, SIGN_IN)
        const credentials = await idToken(provider)
        if (!credentials) return null
        return adapter.signInWithIdToken(provider, credentials)
      },
      success(entity, signIn, api) {
        if (!signIn) {
          entity.status = "idle"
          return
        }
        signedIn(entity, signIn, api)
      },
    }),

    ...request("redirectFinish", {
      run: () => adapter.finishRedirect(),
      success(entity, signIn, api) {
        if (!signIn) {
          entity.status = "idle"
          return
        }
        signedIn(entity, signIn, api)
      },
    }),

    ...request("identitiesLoad", {
      async run() {
        const [identities, passkeys] = await Promise.all([
          adapter.listIdentities?.(),
          methods.includes("passkey")
            ? adapter.listPasskeys?.().catch(() => [])
            : null,
        ])
        return { identities: identities ?? [], passkeys: passkeys ?? [] }
      },
      success(entity, { identities, passkeys }) {
        entity.identities = identities
        entity.passkeys = passkeys
        entity.status = "idle"
      },
      // A list that can't be read is an empty one, not an error on the screen.
      error(entity) {
        entity.status = "idle"
        entity.error = null
      },
    }),

    ...request("identityLink", {
      async run(provider) {
        if (!PROVIDERS.includes(provider)) {
          return Boolean(await redirect(provider, LINK))
        }
        const credentials = await idToken(provider)
        if (!credentials) return false
        await adapter.linkIdToken(provider, credentials)
        return true
      },
      success(entity, isLinked, api) {
        if (isLinked) loadIdentities(entity, api)
        else entity.status = "idle"
      },
      error: unlessCancelled,
    }),

    ...request("linkFinish", {
      run: () => adapter.finishRedirect(),
      success(entity, _, api) {
        loadIdentities(entity, api)
      },
    }),

    ...request("identityUnlink", {
      run: (id) => adapter.unlinkIdentity(id),
      success(entity, _, api) {
        loadIdentities(entity, api)
      },
    }),

    ...request("passkeySignIn", {
      async run() {
        await passkeyReady
        return adapter.signInWithPasskey()
      },
      success(entity, user, api) {
        signedIn(entity, { user, isNew: false }, api)
      },
      error: unlessCancelled,
    }),

    ...request("passkeyAdd", {
      async run() {
        await passkeyReady
        await adapter.addPasskey()
      },
      success(entity, _, api) {
        loadIdentities(entity, api)
        entity.isPasskeyAdded = true
      },
      error: unlessCancelled,
    }),

    ...request("passkeyRemove", {
      run: (id) => adapter.removePasskey(id),
      success(entity, _, api) {
        loadIdentities(entity, api)
      },
    }),

    ...request("signOut", {
      run: () => adapter.signOut(),
      success(entity) {
        entity.user = null
        forgetWaysIn(entity)
        reset(entity)
      },
    }),

    accountEraseAsk(entity) {
      entity.isEraseAsked = true
    },

    accountEraseCancel(entity) {
      entity.isEraseAsked = false
    },

    ...request("accountErase", {
      run: () => adapter.eraseAccount(),
      success(entity) {
        entity.user = null
        forgetWaysIn(entity)
        reset(entity)
      },
    }),
  }

  function request(name, handlers) {
    return handleRequest(
      name,
      {
        ...handlers,
        error(entity, code, api) {
          handlers.error?.(entity, code, api)
          // Unless the request keeps its error to itself.
          if (entity.error === SECOND_FACTOR_REQUIRED) {
            api.notify(`#${entity.id}:${SECOND_FACTOR_REQUIRED}`)
          }
        },
      },
      { toError: (error) => adapter.errorCode?.(error) ?? "unknown" },
    )
  }

  // What this device can use, with only the providers and passkeys in
  // `enabled`, unless it is null. An iOS app that offers Apple shows the
  // others along with it.
  function offered(enabled) {
    const isOn = (method) =>
      ALWAYS_ON.includes(method) || !enabled || enabled.includes(method)
    const available = methods.filter(isAvailable).filter(isOn)
    const isAppleMissing =
      platform() === "ios" &&
      methods.includes("apple") &&
      !available.includes("apple")
    if (!isAppleMissing) return available
    return available.filter((method) => OWN_METHODS.includes(method))
  }

  // What is on before the backend answers: nothing it is asked about.
  function knownBeforeAsking() {
    if (!adapter.enabledProviders && !adapter.passkeysEnabled) return null
    if (adapter.enabledProviders) {
      return adapter.passkeysEnabled ? [] : ["passkey"]
    }
    return methods.filter((method) => method !== "passkey")
  }

  function findEnabled(entity, api) {
    if (!adapter.enabledProviders && !adapter.passkeysEnabled) return
    if (methods.every((method) => ALWAYS_ON.includes(method))) return
    const { id } = entity
    Promise.all([
      adapter.enabledProviders?.() ?? methods,
      adapter.passkeysEnabled?.() ?? true,
    ]).then(
      ([providers, hasPasskeys]) =>
        api.notify(`#${id}:providersFound`, [
          ...providers.filter((method) => method !== "passkey"),
          ...(hasPasskeys ? ["passkey"] : []),
        ]),
      () => {},
    )
  }

  function isAvailable(method) {
    if (PROVIDERS.includes(method)) return providers.includes(method)
    if (method === "passkey") {
      return isNative() ? Boolean(nativePasskey) : hasWebAuthn()
    }
    if (OWN_METHODS.includes(method)) return true
    if (!adapter.startRedirect) return false
    return !isNative() || Boolean(hasSocialLogin && socialLogin.callbackScheme)
  }

  // The provider's ID token, with a nonce the token signs, or null when the
  // person closes its prompt. Safari only lets a tap open the provider's popup
  // at once: whatever can be ready before the tap is not awaited here.
  async function idToken(provider) {
    if (!started.has(startOf(provider))) await startSocialLogin(provider)
    const nonce = nextNonce ?? (await createNonce())
    nextNonce = null
    prepareNonce()
    let response
    try {
      response = await socialLogin.plugin.login({
        provider,
        options: {
          ...(provider === "apple" && { scopes: APPLE_SCOPES }),
          ...(nonce && { nonce: nonce.hashed }),
        },
      })
    } catch (error) {
      if (error?.code === USER_CANCELLED) return null
      throw error
    }
    const {
      idToken: token,
      accessToken,
      authorizationCode,
      profile,
    } = response.result
    if (!token) throw new Error(`${provider} gave no ID token`)
    if (provider !== "apple") {
      return {
        token,
        nonce: nonce?.raw,
        accessToken: accessToken?.token,
        name: fullName(profile),
      }
    }
    // Apple's code, which the plugin puts in place of the access token unless
    // told otherwise, trades for a refresh token to revoke on erasure.
    return {
      token,
      nonce: nonce?.raw,
      name: fullName(profile),
      code: authorizationCode ?? accessToken?.token,
      redirectUri: isNative()
        ? undefined
        : (socialLogin.apple.redirectUrl ?? globalThis.location?.href),
    }
  }

  async function redirect(provider, purpose) {
    const options = { link: purpose === LINK }
    if (!isNative()) {
      const url = await adapter.startRedirect(
        provider,
        globalThis.location.href,
        options,
      )
      globalThis.sessionStorage.setItem(REDIRECT_KEY, purpose)
      globalThis.location.assign(url)
      return new Promise(() => {})
    }
    const scheme = socialLogin.callbackScheme
    const url = await adapter.startRedirect(
      provider,
      `${scheme}://${CALLBACK_HOST}`,
      options,
    )
    let callbackURL
    try {
      ;({ callbackURL } = await socialLogin.plugin.openAuthSession({
        url,
        callbackURLScheme: scheme,
      }))
    } catch (error) {
      if (error?.code === USER_CANCELLED) return null
      throw error
    }
    return adapter.finishRedirect(callbackURL)
  }

  // A plugin that fails to start fails the sign-ins that need it, not the
  // entity's creation.
  function startPlugins() {
    if (providers.length) prepareNonce()
    providers.forEach((provider) => startSocialLogin(provider).catch(() => {}))
    if (nativePasskey && methods.includes("passkey")) {
      passkeyReady ??= nativePasskey.autoShimWebAuthn()
      passkeyReady.catch(() => {})
    }
  }

  // In the apps, a redirectUrl makes the plugin post Apple's answer to it.
  function pluginSettings(provider) {
    const settings = socialLogin[provider]
    if (provider !== "apple" || !isNative()) return settings
    return { ...settings, redirectUrl: undefined }
  }

  // A nonce signs one sign-in: each leaves the next one's ready.
  function prepareNonce() {
    createNonce().then(
      (nonce) => {
        nextNonce = nonce
      },
      () => {},
    )
  }

  // In a browser each provider starts by itself, so that one whose script is
  // blocked, as Apple's may be, leaves the others working. The apps' plugin
  // takes them all at once.
  function startOf(provider) {
    return isNative() ? SOCIAL_LOGIN_PLUGIN : provider
  }

  // A start that failed, such as offline, is tried again by the next sign-in.
  function startSocialLogin(provider) {
    const key = startOf(provider)
    if (!starts.has(key)) {
      const names = isNative() ? providers : [provider]
      const settings = Object.fromEntries(
        names.map((name) => [name, pluginSettings(name)]),
      )
      // One at a time: called twice before its web code has loaded, a Capacitor
      // plugin is created twice, and the settings of the first are lost.
      const run = () => socialLogin.plugin.initialize(settings)
      const start = lastStart ? lastStart.then(run) : run()
      lastStart = start.catch(() => {})
      starts.set(
        key,
        start.then(
          () => {
            started.add(key)
          },
          (error) => {
            starts.delete(key)
            throw error
          },
        ),
      )
    }
    return starts.get(key)
  }
}

function unlessCancelled(entity, code) {
  if (code !== CANCELLED) return
  entity.status = "idle"
  entity.error = null
}

// What a page that left for a provider went for, once back: SIGN_IN or LINK.
function backFromRedirect() {
  const storage = globalThis.sessionStorage
  if (isNative() || !storage) return null
  const purpose = storage.getItem(REDIRECT_KEY)
  storage.removeItem(REDIRECT_KEY)
  return purpose
}

function loadIdentities(entity, api) {
  api.notify(`#${entity.id}:identitiesLoad`)
}

function forgetWaysIn(entity) {
  entity.identities = []
  entity.passkeys = []
}

function fullName(profile) {
  if (profile?.name) return profile.name
  const parts = [profile?.givenName, profile?.familyName].filter(Boolean)
  return parts.length ? parts.join(" ") : undefined
}

function platform() {
  return globalThis.Capacitor?.getPlatform?.() ?? "web"
}

// An app built before the plugin was added runs newer web code through live
// updates without it.
function hasNativePlugin(name) {
  return globalThis.Capacitor?.isPluginAvailable?.(name) ?? false
}

function hasWebAuthn() {
  return (
    typeof globalThis.PublicKeyCredential === "function" &&
    typeof globalThis.navigator?.credentials?.get === "function"
  )
}

// The provider signs the hash into its ID token; the backend gets the nonce
// itself and compares. Without Web Crypto, as on a dev server reached by IP
// over plain HTTP, the token goes without one.
async function createNonce() {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return null
  const raw = toHex(
    globalThis.crypto.getRandomValues(new Uint8Array(NONCE_BYTES)),
  )
  const digest = await subtle.digest("SHA-256", new TextEncoder().encode(raw))
  return { raw, hashed: toHex(new Uint8Array(digest)) }
}

function toHex(bytes) {
  return Array.from(bytes, (byte) =>
    byte.toString(HEX).padStart(BYTE_HEX_LENGTH, "0"),
  ).join("")
}

function signedIn(entity, { user, isNew }, api) {
  entity.user = user
  reset(entity)
  api.notify(`#${entity.id}:signedIn`, { user, isNew })
  loadIdentities(entity, api)
}

function reset(entity, email = "") {
  entity.step = "email"
  entity.email = email
  entity.codeFor = null
  entity.status = "idle"
  entity.error = null
  entity.isCodeResent = false
  entity.isPasswordVisible = false
  entity.isEraseAsked = false
  entity.isPasskeyAdded = false
}

function showCode(entity, purpose) {
  entity.step = "code"
  entity.codeFor = purpose
  entity.isCodeResent = false
}
