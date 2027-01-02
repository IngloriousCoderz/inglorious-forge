import type { AsyncEvents } from "@inglorious/store/async"

import { Api } from "./rendering/mount"

/** The signed-in user, as the backend describes them. */
export interface AuthUser {
  id: string
  email?: string
  [key: string]: unknown
}

/** What a code sent by email is for. */
export type AuthCodePurpose = "signIn" | "signUp" | "reset"

/** How people sign in: a password, a code sent by email, a passkey or a provider. */
export type AuthMethod =
  "password" | "code" | "passkey" | AuthProvider | AuthRedirectProvider

/** The providers whose ID token signs in. */
export type AuthProvider = "google" | "apple"

/** The providers that sign in with a redirect, by the backend's name for them. */
export type AuthRedirectProvider =
  "microsoft" | "facebook" | "linkedin" | "github" | "discord" | (string & {})

/**
 * What went wrong, as a key the screen turns into words. `"cancelled"`, for a
 * prompt the person closed, never stays on the entity.
 */
export type AuthError =
  | "invalidEmail"
  | "invalidCode"
  | "weakPassword"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "accountExists"
  | "passkeyExists"
  | "identityExists"
  | "lastIdentity"
  | "secondFactorRequired"
  | "rateLimited"
  | "captcha"
  | "network"
  | "cancelled"
  | "unknown"

/** Where accounts live. Each call rejects on failure. */
export interface AuthAdapter {
  /** Calls `listener` with the user on every sign-in and sign-out, and once the saved session is known. */
  onSessionChange(listener: (user: AuthUser | null) => void): () => void
  /** Whether the email has an account: skips straight to the password or the new account. */
  accountExists?(email: string): Promise<boolean>
  signIn(email: string, password: string): Promise<AuthUser>
  /** The user when signed in at once, `null` when the email needs confirming with a code. */
  signUp(
    email: string,
    password: string,
    data?: Record<string, unknown>,
  ): Promise<AuthUser | null>
  /** Sends a sign-in code, creating the account on first use. */
  sendCode(email: string): Promise<void>
  verifyCode(
    email: string,
    code: string,
    purpose: AuthCodePurpose,
  ): Promise<AuthUser>
  /** Signs in with the token of an email's link instead of its code. */
  verifyLink(tokenHash: string, purpose: AuthCodePurpose): Promise<AuthUser>
  resendCode(email: string, purpose: AuthCodePurpose): Promise<void>
  sendResetCode(email: string): Promise<void>
  /** Sets the signed-in user's new password. */
  updatePassword(password: string): Promise<AuthUser>
  signOut(): Promise<void>
  /** Deletes the signed-in user's account and everything that is theirs, then signs out. */
  eraseAccount(): Promise<void>
  /** The key for a failure. */
  errorCode?(error: unknown): AuthError
  /** Called as soon as the next step is known, such as to solve a CAPTCHA early. */
  prepare?(action: "signIn" | "signUp"): void
  /** Signs in with a provider's ID token, creating the account on first use. */
  signInWithIdToken?(
    provider: AuthProvider,
    credentials: AuthIdToken,
  ): Promise<AuthSignIn>
  /** Signs in with a passkey the person picks. */
  signInWithPasskey?(): Promise<AuthUser>
  /** Adds a passkey to the signed-in user's account. */
  addPasskey?(): Promise<void>
  /** The signed-in account's passkeys. */
  listPasskeys?(): Promise<AuthPasskey[]>
  /** Removes a passkey from the signed-in account. */
  removePasskey?(id: string): Promise<void>
  /**
   * The provider's address to go to, which comes back to `redirectTo`, to sign
   * in or, with `link`, to add the provider to the signed-in account.
   */
  startRedirect?(
    provider: AuthRedirectProvider,
    redirectTo: string,
    options?: { link?: boolean },
  ): Promise<string>
  /**
   * Signs in with the address the provider came back to, or in a browser
   * with the page's own. `null` when the person said no.
   */
  finishRedirect?(callbackUrl?: string): Promise<AuthSignIn | null>
  /** The signed-in account's ways in. */
  listIdentities?(): Promise<AuthIdentity[]>
  /** Adds a provider to the signed-in account with its ID token. */
  linkIdToken?(provider: AuthProvider, credentials: AuthIdToken): Promise<void>
  /** Removes a way in from the signed-in account. */
  unlinkIdentity?(id: string): Promise<void>
  /**
   * The providers the backend has on: until it answers, the screen shows
   * none, and a provider turned off there hides its button.
   */
  enabledProviders?(): Promise<AuthMethod[]>
  /**
   * Whether the backend has passkeys on: until it answers, the screen offers
   * none.
   */
  passkeysEnabled?(): Promise<boolean>
}

/** A way into the account: `"email"` for its email, or a provider. */
export interface AuthIdentity {
  id: string
  provider: string
  email?: string
}

/** A passkey of the account. Times are ISO strings. */
export interface AuthPasskey {
  id: string
  name?: string
  createdAt: string
  lastUsedAt?: string
}

/** What a provider's sign-in hands over to the backend. */
export interface AuthIdToken {
  token: string
  /** The nonce whose hash the provider signed into the token. */
  nonce?: string
  /** Google's access token, which its ID token may carry the hash of. */
  accessToken?: string
  /**
   * The person's name, as the provider told the app: Apple does on the first
   * sign-in only, and never in its token.
   */
  name?: string
  /** Apple's authorization code, to trade for a token to revoke later. */
  code?: string
  /** The address Apple's code was issued for, on the web. */
  redirectUri?: string
}

/** `SocialLogin` from `@capgo/capacitor-social-login`, as far as sign-in goes. */
export interface SocialLoginPlugin {
  initialize(options: Record<string, unknown>): Promise<void>
  login(options: {
    provider: AuthProvider
    options: { scopes?: string[]; nonce?: string }
  }): Promise<{
    /**
     * Google's and Apple's carry `idToken` and `profile`, and Google's
     * `accessToken.token`.
     */
    result: object
  }>
  openAuthSession(options: {
    url: string
    callbackURLScheme: string
  }): Promise<{ callbackURL: string }>
}

/** `CapacitorPasskey` from `@capgo/capacitor-passkey`, as far as sign-in goes. */
export interface PasskeyPlugin {
  autoShimWebAuthn(): Promise<unknown>
}

/** What `#id:signedIn` carries, whoever signed in and however. */
export interface AuthSignIn {
  user: AuthUser
  /** The account was just created. */
  isNew: boolean
}

export interface AuthConfig {
  adapter: AuthAdapter
  /** Defaults to `["password"]`. */
  methods?: AuthMethod[]
  /**
   * With both `"password"` and `"code"`, the email leads to a code rather than
   * a password, which `signInShow` moves on to. Defaults to `false`.
   */
  isCodeFirst?: boolean
  /** Defaults to 8. */
  minPasswordLength?: number
  /**
   * For `"google"` and `"apple"`: the plugin, and the options of its
   * `initialize` for each. For the other providers in a native app: the
   * plugin, and the URL scheme the app registers, which they come back to.
   */
  socialLogin?: {
    plugin: SocialLoginPlugin
    google?: Record<string, unknown>
    apple?: Record<string, unknown>
    callbackScheme?: string
  }
  /** For `"passkey"` in a native app, which has no WebAuthn of its own. */
  passkey?: { plugin: PasskeyPlugin }
}

export interface AuthEntity {
  id?: string
  type: string
  user: AuthUser | null
  /** The saved session has been read: until then, the user is unknown. */
  isReady: boolean
  /** The methods this device can use. */
  methods: AuthMethod[]
  step: "email" | "password" | "signUp" | "code" | "reset"
  email: string
  codeFor: AuthCodePurpose | null
  /** `"idle"` until the first request. */
  status: "idle" | "loading" | "success" | "error"
  error: AuthError | null
  isCodeResent: boolean
  /** The step's passwords show as text. */
  isPasswordVisible: boolean
  /** The user asked to erase their account and hasn't confirmed yet. */
  isEraseAsked: boolean
  /** A passkey was just added to the account. */
  isPasskeyAdded: boolean
  /** The signed-in account's ways in, empty until read. */
  identities: AuthIdentity[]
  /** The signed-in account's passkeys, empty until read. */
  passkeys: AuthPasskey[]
}

type Handler<TPayload = void> = (
  entity: AuthEntity,
  payload: TPayload,
  api?: Api,
) => void

export type AuthType = {
  create(entity: AuthEntity, payload?: unknown, api?: Api): void
  destroy(entity: AuthEntity): void
  sessionChange: Handler<AuthUser | null>
  providersFound: Handler<AuthMethod[]>
  emailSubmit: Handler<string>
  signInSubmit: Handler<string>
  signUpShow: Handler
  signInShow: Handler
  signUpSubmit: Handler<{
    password: string
    data?: Record<string, unknown>
  }>
  codeRequest: Handler
  codeSubmit: Handler<string>
  codeResend: Handler
  linkSubmit: Handler<{ tokenHash: string; purpose?: AuthCodePurpose }>
  resetRequest: Handler
  resetSubmit: Handler<{ code: string; password: string }>
  back: Handler
  passwordVisibilityChange: Handler<boolean>
  signOut: Handler
  accountEraseAsk: Handler
  accountEraseCancel: Handler
  accountErase: Handler
} & AsyncEvents<"emailCheck", AuthEntity, string, boolean> &
  AsyncEvents<
    "signIn",
    AuthEntity,
    { email: string; password: string },
    AuthUser
  > &
  AsyncEvents<
    "signUp",
    AuthEntity,
    { email: string; password: string; data?: Record<string, unknown> },
    AuthUser | null
  > &
  AsyncEvents<"codeSend", AuthEntity, string, void> &
  AsyncEvents<
    "codeVerify",
    AuthEntity,
    { email: string; code: string; purpose: AuthCodePurpose },
    AuthUser
  > &
  AsyncEvents<
    "linkVerify",
    AuthEntity,
    { tokenHash: string; purpose: AuthCodePurpose },
    AuthSignIn
  > &
  AsyncEvents<
    "resend",
    AuthEntity,
    { email: string; purpose: AuthCodePurpose },
    void
  > &
  AsyncEvents<"resetSend", AuthEntity, string, void> &
  AsyncEvents<
    "passwordReset",
    AuthEntity,
    { email: string; code: string; password: string },
    AuthUser
  > &
  AsyncEvents<
    "providerSignIn",
    AuthEntity,
    AuthProvider | AuthRedirectProvider,
    AuthSignIn | null
  > &
  AsyncEvents<"redirectFinish", AuthEntity, void, AuthSignIn | null> &
  AsyncEvents<
    "identitiesLoad",
    AuthEntity,
    void,
    { identities: AuthIdentity[]; passkeys: AuthPasskey[] }
  > &
  AsyncEvents<
    "identityLink",
    AuthEntity,
    AuthProvider | AuthRedirectProvider,
    boolean
  > &
  AsyncEvents<"linkFinish", AuthEntity, void, AuthSignIn | null> &
  AsyncEvents<"identityUnlink", AuthEntity, string, void> &
  AsyncEvents<"passkeySignIn", AuthEntity, void, AuthUser> &
  AsyncEvents<"passkeyAdd", AuthEntity, void, void> &
  AsyncEvents<"passkeyRemove", AuthEntity, string, void> &
  AsyncEvents<"signOut", AuthEntity, void, void> &
  AsyncEvents<"accountErase", AuthEntity, void, void>

/** The type behind a sign-in screen, holding the signed-in `user`. */
export declare function createAuth(config: AuthConfig): AuthType

/** An authenticator app, with what sets it up until its first code. */
export interface SecondFactor {
  id: string
  /** The address of an image the authenticator app scans. */
  qrCode?: string
  /** The same as a text, to type into the app. */
  secret?: string
  /** Opens the authenticator app on the same phone. */
  uri?: string
}

/** Where second factors live. Each call rejects on failure. */
export interface SecondFactorAdapter {
  /** The person's authenticator app, or a new one to set up. */
  loadFactor(): Promise<SecondFactor>
  /** Gives the session its second factor. */
  verifyFactor(id: string, code: string): Promise<void>
  errorCode?(error: unknown): AuthError
}

export interface SecondFactorEntity {
  id: string
  type: string
  factor: SecondFactor | null
  status: "idle" | "loading" | "success" | "error"
  error: AuthError | null
  [key: string]: unknown
}

export type SecondFactorType = {
  create(entity: SecondFactorEntity): void
  /** Forgets the factor, such as when someone else signs in. */
  reset(entity: SecondFactorEntity): void
  codeSubmit(entity: SecondFactorEntity, code: string, api: Api): void
} & AsyncEvents<"load", SecondFactorEntity, void, SecondFactor> &
  AsyncEvents<
    "codeVerify",
    SecondFactorEntity,
    { id: string; code: string },
    void
  >

/**
 * The type behind the screen that asks for the code of an authenticator app.
 * Its entity gets `verified` once the session has its second factor.
 */
export declare function createSecondFactor(config: {
  adapter: SecondFactorAdapter
}): SecondFactorType
