import type { SupabaseClient, User } from "@supabase/supabase-js"

/**
 * The backend's address as this page can reach it: a local backend
 * (`localhost`, `127.0.0.1`) is reached by the address the page came from
 * when that is a network address, as on a phone running the app from a
 * computer's dev server. Anything else is returned as it is.
 * @param pageHost Defaults to `location.hostname`.
 */
export declare function backendUrl(url: string, pageHost?: string): string

/** Delivers a backend's changes, one table at a time, as `withLiveReload` expects. */
export interface LiveSource {
  /** Calls `onChange` on every change to `table`; returns the unsubscribe. */
  subscribe(table: string, onChange: () => void): () => void
}

export interface RealtimeSourceOptions {
  /** Defaults to `"public"`. */
  schema?: string
}

/**
 * A live source over Supabase Realtime: one channel per table, joined once
 * the saved session is restored, which tells its subscribers when it joins
 * again after a dropped connection.
 */
export declare function realtimeSource(
  client: SupabaseClient,
  options?: RealtimeSourceOptions,
): LiveSource

/**
 * Whether a Supabase call failed because the server couldn't be reached, as
 * opposed to the server refusing it, for every client: PostgREST, Functions,
 * Auth and Storage.
 */
export declare function isNetworkError(error: unknown): boolean

/**
 * The signed-in user as this device's session holds it, or `null`. It asks
 * the Auth server nothing, unlike `auth.getUser()`, so concurrent requests
 * don't queue behind each other's round trip. Throws when the session can't
 * be refreshed.
 */
export declare function sessionUser(
  client: SupabaseClient,
): Promise<User | null>

/** A public Storage bucket where each user has a folder named after their id. */
export interface UserFiles {
  /**
   * Uploads a file for the signed-in user, under a name nobody can guess, and
   * resolves to its path. Throws when no one is signed in.
   */
  upload(file: Blob): Promise<string>
  remove(path: string): Promise<void>
  /** The file's public address, or `null` without a path. */
  url(path: string | null | undefined): string | null
}

/**
 * The files of the signed-in user in a public Storage bucket, such as their
 * photo.
 */
export declare function userFiles(
  client: SupabaseClient,
  bucket: string,
): UserFiles

/** The Turnstile widget failed, or its script could not load. */
export declare class CaptchaError extends Error {
  /** Turnstile's error code, or what went wrong, such as `"timeout"`. */
  code: string
  constructor(code: string)
}

/**
 * Whether a call failed on the CAPTCHA: the widget's own `CaptchaError`, or
 * Supabase Auth refusing the token with `captcha_failed`.
 */
export declare function isCaptchaError(error: unknown): boolean

export interface CaptchaOptions {
  /** The Turnstile site key. Without one, every token is `undefined`. */
  siteKey?: string
  /** Where the widget goes, or its id. It only shows when the person must act. */
  element: string | (() => Element | null)
  /** The widget's language, such as the app's locale. Defaults to `"auto"`. */
  language?: string | (() => string)
}

export interface Captcha {
  /** Starts solving the challenge, so that `token(action)` needn't wait. */
  prepare(action: string): void
  /** A single-use token for one Supabase Auth call, as `options.captchaToken`. */
  token(action: string): Promise<string | undefined>
}

/** Turnstile tokens for Supabase Auth's CAPTCHA protection. */
export declare function createCaptcha(options: CaptchaOptions): Captcha

export interface SupabaseNativeUpdateOptions {
  /** Defaults to `"app_versions"`. */
  table?: string
  /** Defaults to 10 seconds. */
  timeoutMs?: number
}

/**
 * The adapter of `createNativeUpdate` from `@inglorious/web/app/update`:
 * each platform's minimum build from a table with `platform`, `min_build` and
 * `store_url`, readable before sign-in.
 */
export declare function supabaseNativeUpdate(
  client: SupabaseClient,
  options?: SupabaseNativeUpdateOptions,
): {
  requirement(
    platform: "android" | "ios",
  ): Promise<{ minBuild: number; storeUrl: string | null } | null>
}

/** Where `publishLiveUpdate` puts the manifest. Defaults to the `live-updates` bucket. */
export declare function liveUpdateManifestUrl(
  projectUrl: string,
  options?: { bucket?: string },
): string

export interface SupabaseAuthOptions {
  /** For Supabase Auth's CAPTCHA protection, from `createCaptcha`. */
  captcha?: Captcha
  /**
   * An Edge Function answering `{ exists }` for `{ email }`, to skip straight
   * to the password or the new account.
   */
  accountExistsFunction?: string
  /**
   * Whether a sign-in code sent to an unknown email creates the account.
   * Defaults to `true`; `false` leaves that to sign-up.
   */
  codeCreatesAccount?: boolean
  /** The Edge Function that erases the caller's account. Defaults to `"erase-account"`. */
  eraseFunction?: string
  /**
   * The Edge Function that keeps Apple's refresh token after an Apple sign-in
   * or link, so erasure can revoke it, and revokes it, called with
   * `{ revoke: true }`, once Apple is disconnected. Unset, the token isn't kept.
   */
  appleTokenFunction?: string
}

type AuthUser = { id: string; email?: string; [key: string]: unknown }
type AuthCodePurpose = "signIn" | "signUp" | "reset"
type AuthError =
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

/**
 * The adapter of `createAuth` from `@inglorious/web/auth`, over Supabase
 * Auth: passwords, codes sent by email (the templates' `{{ .Token }}`),
 * password resets, Google and Apple ID tokens, other providers by redirect,
 * linking them to the account, passkeys, and account erasure
 * through an Edge Function.
 */
export declare function supabaseAuth(
  client: SupabaseClient,
  options?: SupabaseAuthOptions,
): {
  onSessionChange(listener: (user: AuthUser | null) => void): () => void
  accountExists?(email: string): Promise<boolean>
  signIn(email: string, password: string): Promise<AuthUser>
  signUp(
    email: string,
    password: string,
    data?: Record<string, unknown>,
  ): Promise<AuthUser | null>
  sendCode(email: string): Promise<void>
  verifyCode(
    email: string,
    code: string,
    purpose: AuthCodePurpose,
  ): Promise<AuthUser>
  verifyLink(tokenHash: string, purpose: AuthCodePurpose): Promise<AuthUser>
  resendCode(email: string, purpose: AuthCodePurpose): Promise<void>
  sendResetCode(email: string): Promise<void>
  /**
   * `isNew` for an account first signed into within a minute of its creation.
   * A `name` goes into the metadata's `full_name` when it has none.
   */
  signInWithIdToken(
    provider: "google" | "apple",
    credentials: {
      token: string
      nonce?: string
      accessToken?: string
      name?: string
      code?: string
      redirectUri?: string
    },
  ): Promise<{ user: AuthUser; isNew: boolean }>
  /**
   * `"microsoft"` and `"linkedin"` stand for Supabase's `azure` and
   * `linkedin_oidc`. With `link`, the provider joins the signed-in account.
   */
  startRedirect(
    provider: string,
    redirectTo: string,
    options?: { link?: boolean },
  ): Promise<string>
  /** Without `callbackUrl`, from the page's address the client has read. */
  finishRedirect(
    callbackUrl?: string,
  ): Promise<{ user: AuthUser; isNew: boolean } | null>
  /** The signed-in account's ways in, with our names for the providers. */
  listIdentities(): Promise<{ id: string; provider: string; email?: string }[]>
  /** Adds Google or Apple to the signed-in account with its ID token. */
  /** The signed-in account's passkeys, from `auth.passkey.list`. */
  listPasskeys(): Promise<
    Array<{ id: string; name?: string; createdAt: string; lastUsedAt?: string }>
  >
  /** Removes a passkey with `auth.passkey.delete`. */
  removePasskey(id: string): Promise<void>
  linkIdToken(
    provider: "google" | "apple",
    credentials: {
      token: string
      nonce?: string
      accessToken?: string
      code?: string
      redirectUri?: string
    },
  ): Promise<void>
  unlinkIdentity(id: string): Promise<void>
  /** The providers turned on in Supabase Auth, read from its public settings. */
  enabledProviders(): Promise<string[]>
  /** Whether passkeys are on in Supabase Auth, read from its public settings. */
  passkeysEnabled(): Promise<boolean>
  signInWithPasskey(): Promise<AuthUser>
  /** Adds a passkey to the signed-in user's account. */
  addPasskey(): Promise<void>
  updatePassword(password: string): Promise<AuthUser>
  signOut(): Promise<void>
  eraseAccount(): Promise<void>
  errorCode(error: unknown): AuthError
  /** Starts the CAPTCHA of the next step, so its token is ready on submit. */
  prepare(action: "signIn" | "signUp"): void
}

export interface SupabaseSecondFactorOptions {
  /** The name the authenticator app shows. Defaults to the project's Site URL. */
  issuer?: string
}

/**
 * The adapter of `createSecondFactor` from `@inglorious/web/auth`, over
 * Supabase Auth's authenticator apps. Verifying a code raises the session to
 * `aal2`, which a policy or a function reads from `auth.jwt() ->> 'aal'`.
 */
export declare function supabaseSecondFactor(
  client: SupabaseClient,
  options?: SupabaseSecondFactorOptions,
): {
  /** The authenticator app set up, or a new one with what sets it up. */
  loadFactor(): Promise<{
    id: string
    qrCode?: string
    secret?: string
    uri?: string
  }>
  verifyFactor(id: string, code: string): Promise<void>
  errorCode(error: unknown): AuthError
}
