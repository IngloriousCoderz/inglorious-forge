/**
 * Helpers for Supabase Edge Functions, which run on Deno. Nothing here imports
 * supabase-js: functions that need a client pass their own.
 */

const DEFAULT_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const HTTP_OK = 200
const HTTP_SERVER_ERROR = 500
const UPSTREAM_DETAIL_LENGTH = 200
const START = 0
const LOCAL_STACK = /kong|localhost|127\.0\.0\.1/
const RESEND_URL = "https://api.resend.com/emails"
const SEND_TIMEOUT_MS = 5000
const BATCH_TIMEOUT_MS = 30000
const LIST_PAGE = 100
const APPLE_AUTH_URL = "https://appleid.apple.com/auth"
const APPLE_AUDIENCE = "https://appleid.apple.com"
const APPLE_SECRET_SECONDS = 300
const APPLE_TOKENS = "apple_tokens"
// What Apple answers for a token that is no longer valid, already revoked.
const APPLE_GONE = "invalid_grant"
const MS_PER_SECOND = 1000
const BASE64_LINE = /-----[^-]+-----|\s/g

/**
 * An environment variable that must be set.
 * @param {string} name
 * @returns {string}
 */
export function env(name) {
  const value = globalThis.Deno?.env.get(name)
  if (!value) throw new Error(`${name} is not set`)
  return value
}

/**
 * A JSON response with CORS headers, which a browser calling the function
 * needs on every answer, errors included.
 * @param {unknown} body
 * @param {number} [status]
 * @param {Record<string, string>} [headers]
 * @returns {Response}
 */
export function json(body, status = HTTP_OK, headers = {}) {
  return Response.json(body, {
    status,
    headers: { ...DEFAULT_CORS, ...headers },
  })
}

/**
 * Wraps a handler: it answers the CORS preflight, and turns a thrown error
 * into a JSON `{ error }` with status 500, so the browser reads the message
 * instead of a CORS failure.
 * @param {(req: Request) => Promise<Response>} handler
 * @param {{ fallbackError?: string }} [options]
 * @returns {(req: Request) => Promise<Response>}
 */
export function handle(handler, { fallbackError = "Unexpected error" } = {}) {
  return async (req) => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: DEFAULT_CORS })
    }
    try {
      return await handler(req)
    } catch (err) {
      const message = err instanceof Error ? err.message : ""
      return json({ error: message || fallbackError }, HTTP_SERVER_ERROR)
    }
  }
}

/**
 * Serves a handler wrapped by `handle`.
 * @param {(req: Request) => Promise<Response>} handler
 * @param {{ fallbackError?: string }} [options]
 */
export function serve(handler, options) {
  globalThis.Deno.serve(handle(handler, options))
}

/**
 * An error for a failed call to another service, with the start of its body.
 * @param {string} service
 * @param {Response} res
 * @returns {Promise<Error>}
 */
export async function upstreamError(service, res) {
  const detail = await res.text()
  return new Error(
    `${service} ${res.status}: ${detail.slice(START, UPSTREAM_DETAIL_LENGTH)}`,
  )
}

/**
 * The bearer token of a request, or `""`.
 * @param {Request} req
 * @returns {string}
 */
export function bearerToken(req) {
  return (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "")
}

/**
 * The signed-in user making the request, from their access token, never from
 * the body. `null` without a valid token.
 * @param {{ auth: { getUser: (jwt: string) => Promise<{ data: { user: unknown } }> } }} client - Usually one with the service role key.
 * @param {Request} req
 */
export async function currentUser(client, req) {
  const token = bearerToken(req)
  if (!token) return null
  const { data } = await client.auth.getUser(token)
  return data.user ?? null
}

/**
 * The caller's IP address, for limits per address, or `null`. Cloudflare,
 * which fronts hosted Supabase, sets `cf-connecting-ip` itself; the first
 * `x-forwarded-for` entry, used only without it, as on the local stack, is
 * whatever the caller sent.
 * @param {Request} req
 * @returns {string | null}
 */
export function clientIp(req) {
  const connecting = req.headers.get("cf-connecting-ip")
  if (connecting) return connecting
  const [first] = (req.headers.get("x-forwarded-for") ?? "").split(",")
  return first.trim() || null
}

/**
 * The `role` claim of the request's JWT, such as `"service_role"`, read
 * without verifying it: the platform verifies the token before the function
 * runs, unless `verify_jwt` is off. Only legacy JWT keys carry a role;
 * `sb_secret_` keys do not.
 * @param {Request} req
 * @returns {string | null}
 */
export function callerRole(req) {
  try {
    const [, payload] = bearerToken(req).split(".")
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
    const bytes = Uint8Array.from(atob(base64), (char) =>
      char.charCodeAt(START),
    )
    return JSON.parse(new TextDecoder().decode(bytes)).role ?? null
  } catch {
    return null
  }
}

/**
 * Whether a Supabase URL is the local stack's, where functions should not
 * reach paid or outside services.
 * @param {string} url - Usually `SUPABASE_URL`.
 * @returns {boolean}
 */
export function isLocalStack(url) {
  return LOCAL_STACK.test(url)
}

/** An error from Resend, with its HTTP status: 429 is the rate or daily limit. */
export class EmailError extends Error {
  /**
   * @param {number} status
   * @param {string} detail
   */
  constructor(status, detail) {
    super(`Resend ${status}: ${detail}`)
    this.name = "EmailError"
    this.status = status
  }
}

/**
 * Sends one email through Resend.
 * @param {{ to: string | string[], subject: string, text?: string, html?: string, headers?: Record<string, string> }} email
 * @param {{ apiKey: string, from: string }} options
 */
export async function sendEmail(email, { apiKey, from }) {
  await postToResend(RESEND_URL, { from, ...email }, apiKey, SEND_TIMEOUT_MS)
}

/**
 * Sends up to 100 emails through Resend in one request, so a rate limit never
 * splits them: they are sent or refused together.
 * @param {Array<{ to: string | string[], subject: string, text?: string, html?: string, headers?: Record<string, string> }>} emails
 * @param {{ apiKey: string, from: string }} options
 */
export async function sendEmails(emails, { apiKey, from }) {
  if (!emails.length) return
  await postToResend(
    `${RESEND_URL}/batch`,
    emails.map((email) => ({ from, ...email })),
    apiKey,
    BATCH_TIMEOUT_MS,
  )
}

/**
 * Deletes a user and the files that are theirs: everything under the folder
 * named after their id in each of `buckets`, the convention Storage policies
 * use (`(storage.foldername(name))[1] = auth.uid()::text`). The database
 * removes their rows through `on delete cascade` foreign keys to
 * `auth.users`. Apple and Google require apps that create accounts to delete
 * them from inside the app.
 *
 * With `apple`, the Sign in with Apple key, it first revokes the user's Apple
 * tokens that `saveAppleToken` kept, as Apple asks of an app that deletes
 * accounts.
 *
 * @param {Object} client A client with the service role key.
 * @param {string} userId
 * @param {{ buckets?: string[], apple?: AppleKey | null }} [options]
 */
export async function eraseUser(client, userId, { buckets = [], apple } = {}) {
  if (apple) await revokeAppleTokens(client, userId, apple)
  for (const bucket of buckets) {
    await removeFolder(client.storage.from(bucket), userId)
  }
  const { error } = await client.auth.admin.deleteUser(userId)
  if (error) throw error
}

/**
 * @typedef {{ teamId: string, keyId: string, privateKey: string }} AppleKey
 * A Sign in with Apple key: the team's id, the key's id and its `.p8` file's
 * contents.
 */

/**
 * The Sign in with Apple key from `APPLE_TEAM_ID`, `APPLE_KEY_ID` and
 * `APPLE_PRIVATE_KEY`, the `.p8` file's contents, or `null` without them.
 * @returns {AppleKey | null}
 */
export function appleKeyFromEnv() {
  const read = (name) => globalThis.Deno?.env.get(name)
  const teamId = read("APPLE_TEAM_ID")
  const keyId = read("APPLE_KEY_ID")
  const privateKey = read("APPLE_PRIVATE_KEY")
  if (!teamId || !keyId || !privateKey) return null
  return { teamId, keyId, privateKey }
}

/**
 * The client secret Apple's token endpoints ask for: a JWT signed with the
 * key, for `clientId`, the Services ID on the web or the bundle ID in the
 * iOS app. It lasts five minutes.
 * @param {AppleKey} key
 * @param {string} clientId
 * @param {number} [now] Milliseconds since the epoch.
 * @returns {Promise<string>}
 */
export async function appleClientSecret(
  { teamId, keyId, privateKey },
  clientId,
  now = Date.now(),
) {
  const issuedAt = Math.floor(now / MS_PER_SECOND)
  const header = { alg: "ES256", kid: keyId }
  const claims = {
    iss: teamId,
    iat: issuedAt,
    exp: issuedAt + APPLE_SECRET_SECONDS,
    aud: APPLE_AUDIENCE,
    sub: clientId,
  }
  const input = `${base64Url(JSON.stringify(header))}.${base64Url(JSON.stringify(claims))}`
  const signingKey = await crypto.subtle.importKey(
    "pkcs8",
    pemBytes(privateKey),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  )
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    signingKey,
    new TextEncoder().encode(input),
  )
  return `${input}.${base64Url(new Uint8Array(signature))}`
}

/**
 * Trades the authorization code of a Sign in with Apple for a refresh token
 * and keeps it, so `eraseUser` can revoke it. The Apple account must be one
 * of the user's ways in. `idToken` tells which client the code is for, and
 * `redirectUri` is the page's address on the web, none in the iOS app.
 *
 * @param {Object} client A client with the service role key.
 * @param {{ id: string, identities?: Array<{ provider: string, identity_data?: { sub?: string } }> }} user The caller, as `currentUser` gives them.
 * @param {{ code: string, idToken: string, redirectUri?: string }} authorization
 * @param {AppleKey} key
 * @param {{ table?: string }} [options] The table, `apple_tokens` by default.
 */
export async function saveAppleToken(
  client,
  user,
  { code, idToken, redirectUri },
  key,
  { table = APPLE_TOKENS } = {},
) {
  const clientId = jwtClaims(idToken).aud
  const res = await appleRequest("token", {
    client_id: clientId,
    client_secret: await appleClientSecret(key, clientId),
    code,
    grant_type: "authorization_code",
    ...(redirectUri && { redirect_uri: redirectUri }),
  })
  const tokens = await res.json()
  const appleIds = (user.identities ?? [])
    .filter((identity) => identity.provider === "apple")
    .map((identity) => identity.identity_data?.sub)
  if (!appleIds.includes(jwtClaims(tokens.id_token).sub)) {
    throw new Error("That Apple account isn't one of the user's ways in")
  }
  const { error } = await client.from(table).upsert({
    user_id: user.id,
    client_id: clientId,
    refresh_token: tokens.refresh_token,
  })
  if (error) throw error
}

/**
 * Revokes the Apple tokens kept for a user and forgets them, as when Apple is
 * disconnected from the account. A token Apple no longer knows, such as one
 * the person revoked from their Apple account, counts as done.
 * @param {Object} client A client with the service role key.
 * @param {string} userId
 * @param {AppleKey} key
 * @param {{ table?: string }} [options] The table, `apple_tokens` by default.
 */
export async function revokeAppleTokens(
  client,
  userId,
  key,
  { table = APPLE_TOKENS } = {},
) {
  const { data, error } = await client
    .from(table)
    .select("client_id, refresh_token")
    .eq("user_id", userId)
  if (error) throw error
  for (const { client_id: clientId, refresh_token: token } of data) {
    await appleRequest(
      "revoke",
      {
        client_id: clientId,
        client_secret: await appleClientSecret(key, clientId),
        token,
        token_type_hint: "refresh_token",
      },
      { isGoneOk: true },
    )
  }
  const { error: deleteError } = await client
    .from(table)
    .delete()
    .eq("user_id", userId)
  if (deleteError) throw deleteError
}

async function appleRequest(path, form, { isGoneOk = false } = {}) {
  const res = await fetch(`${APPLE_AUTH_URL}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form),
  })
  if (res.ok) return res
  const detail = await res.text()
  if (isGoneOk && detail.includes(APPLE_GONE)) return res
  throw new Error(
    `Apple ${res.status}: ${detail.slice(START, UPSTREAM_DETAIL_LENGTH)}`,
  )
}

function jwtClaims(token) {
  const [, payload] = token.split(".")
  return JSON.parse(new TextDecoder().decode(fromBase64Url(payload)))
}

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/")
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(START))
}

function base64Url(value) {
  const bytes =
    typeof value === "string" ? new TextEncoder().encode(value) : value
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

// A `.p8` file's key, its line breaks also written as `\n` in one line.
function pemBytes(pem) {
  const base64 = pem.replace(/\\n/g, "").replace(BASE64_LINE, "")
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(START))
}

async function postToResend(url, body, apiKey, timeoutMs) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new EmailError(res.status, await res.text())
}

// Storage lists a folder's subfolders as entries without an id.
async function removeFolder(bucket, folder) {
  while (true) {
    const { data, error } = await bucket.list(folder, { limit: LIST_PAGE })
    if (error) throw error
    if (!data.length) return
    for (const subfolder of data.filter((entry) => entry.id === null)) {
      await removeFolder(bucket, `${folder}/${subfolder.name}`)
    }
    const files = data.filter((entry) => entry.id !== null)
    if (!files.length) continue
    const { error: removeError } = await bucket.remove(
      files.map((file) => `${folder}/${file.name}`),
    )
    if (removeError) throw removeError
  }
}
