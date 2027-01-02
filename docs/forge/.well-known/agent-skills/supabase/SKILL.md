---
name: supabase
description: "@inglorious/supabase: supabaseAuth for createAuth (passwords, email codes, reset, Google and Apple ID tokens, OAuth redirects, passkeys, account erasure), realtimeSource for withLiveReload (entities reload when their tables change), createCaptcha for Auth's Turnstile, isNetworkError, sessionUser (the signed-in user without a request), userFiles (a user's files in Storage, such as a photo), supabaseNativeUpdate for mandatory native updates, publishLiveUpdate for signed live updates, and Edge Function helpers in /edge (CORS, errors, caller, IP, Resend, eraseUser, revoking Apple tokens)."
---

# @inglorious/supabase

## Client

```javascript
import { backendUrl } from "@inglorious/supabase";
export const supabase = createClient(backendUrl(import.meta.env.VITE_SUPABASE_URL), key);
```

`backendUrl(url, pageHost = location.hostname)`: a local backend (`localhost`, `127.0.0.1`) is reached at the page's host when that is a network address, as on a phone running the app from the dev server; anything else is unchanged.

## Live entities

```javascript
import { realtimeSource } from "@inglorious/supabase";
import { withLiveReload } from "@inglorious/web/decorators/with-live-reload";

const live = realtimeSource(supabase);

const types = {
  ApplicationList: [ApplicationList, withLiveReload({ source: live, tables: ["applications", "jobs"] })],
  ApplicationDetail: [
    ApplicationDetail,
    withLiveReload({
      source: live,
      tables: ["applications", "jobs"],
      payload: (entity) => entity.applicationId,
      isLive: (entity, api) => api.getEntity("router").route === entity.id,
    }),
  ],
};
```

`withLiveReload` options: `source`, `tables`, `event` (`"load"`), `payload`, `isLive`, `delay` (300 ms). TS: `withLiveReload<MyEntity, AppApi>(...)` types `api` in `payload` and `isLive`. Also reloads on visibility/online; unsubscribes on destroy. `realtimeSource(client, { schema })`: one channel per table, joined after `getSession()`, notifies on rejoin.

- Reload what the entity shows; don't match changes to rows (RLS deletes carry only the key).
- Never open channels by hand at boot: they join as anonymous.
- Apply your own writes immediately; Realtime is for others' changes.
- Don't overwrite a dirty form on reload: check `entity.isPristine`.
- `alter publication supabase_realtime add table public.<table>;`
- `isNetworkError(error)`: the call never reached the server (any client). Show "offline", not "Failed to fetch".
- `sessionUser(client)` → the session's user or `null`, with no request to Auth. Use it on the client, never `auth.getUser()`: that is a round trip under the session lock, so concurrent loaders queue one after the other. RLS still checks the token.
- `userFiles(client, bucket)` → `{ upload(blob) → path, remove(path), url(path) }`: the signed-in user's files in a public bucket, under `<user id>/<random>`. The bucket needs insert, select and delete policies on `(storage.foldername(name))[1] = auth.uid()::text`; list it in `eraseUser`'s `buckets`.

## Native updates

`createNativeUpdate({ adapter: supabaseNativeUpdate(supabase, { table, timeoutMs }) })` reads `min_build`, `store_url` by `platform` from `app_versions` (RLS select for `anon, authenticated`). Raise a platform's `min_build` only once its build is live in that store.

## Live updates

`@inglorious/supabase/live-update` (Node): `publishLiveUpdate({ dist, release, minBuild, privateKey, projectUrl, serviceKey, bucket, keepBundles })` zips, signs (RSA-SHA256, base64) and uploads `bundles/<release>.zip` and `manifest.json` to a public bucket (`live-updates`), then deletes all but the newest `keepBundles` (2) zips; a failed cleanup only warns. `generateLiveUpdateKeys()` → PEM pair; keep the private key off CI and Vercel. `liveUpdateManifestUrl(projectUrl)` from the main entry, for `createLiveUpdate`. CLI `inglorious-live-update`: `keys` (private to `~/.config/<name>/live-update.pem` or `LIVE_UPDATE_PRIVATE_KEY`, public to `live-update.pub.pem`), `build` (vite build, `.env` over `.env.local`, stamps `VITE_LIVE_UPDATE_RELEASE`), `release` (builds HEAD in a clean worktree, publishes for `package.json` `liveUpdate.minBuild`+; Supabase CLI login or `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`), `release --on-push` (pre-push: only when `main` gets app changes).

## Sign-in

`supabaseAuth(supabase, { captcha, accountExistsFunction, codeCreatesAccount = true, eraseFunction = "erase-account", appleTokenFunction })` is the adapter of `createAuth` from [web](../web/SKILL.md). Codes are the email templates' `{{ .Token }}` (Confirm signup, Magic Link, Reset Password); verify types `email`, `recovery`; `verifyLink(tokenHash)` for `{{ .TokenHash }}` links; `prepare(action)` starts the CAPTCHA once the email check knows the next step. `onSessionChange` re-reads `getSession()` after each event (a late `USER_UPDATED` can follow `SIGNED_OUT`), and asks the server about each new access token before reporting its user: an account erased elsewhere (`user_not_found`, `session_not_found`) is signed out locally; a network failure keeps the session. A `getSession()` that rejects (secure storage failing at launch) reports nothing and retries with backoff (0.5s, doubling, up to 30s); a newer event takes over. `eraseAccount` invokes the function, then `signOut({ scope: "local" })`. `signInWithIdToken(provider, { token, nonce, accessToken, name, code, redirectUri })` → `auth.signInWithIdToken` with a CAPTCHA token, then `updateUser({ data: { full_name: name } })` when the metadata has no `full_name` (Apple's name reaches only the app, once), `isNew` when `last_sign_in_at` is within a minute of `created_at`; providers on with the client IDs (comma-separated). `startRedirect(provider, redirectTo, { link })` → `auth.signInWithOAuth` (or `auth.linkIdentity` with `link`) `{ skipBrowserRedirect: true }` URL (`microsoft` → `azure` with `scopes: "email"`, `linkedin` → `linkedin_oidc`, others as is); `finishRedirect(callbackUrl)` parses hash and query: `error=access_denied` → `null`, another error throws with its `code`, `code` → `exchangeCodeForSession`, tokens → `setSession`; without a URL (browser) awaits `auth.initialize()`, which reads the page's own (`detectSessionInUrl`); then `{ user, isNew }` from `getSession()`. Redirect URLs go in Authentication → URL Configuration (`[auth] additional_redirect_urls` locally). `enabledProviders()` → our names of the `external` providers on in `GET ${auth.url}/settings` (with `auth.headers`, `auth.fetch`), without `email`/`phone`; `passkeysEnabled()` → its `passkeys_enabled` (calls at once share the request); `listIdentities()` → `[{ id: identity_id, provider (our names), email }]` from `getUserIdentities`; `linkIdToken(provider, { token, nonce, accessToken, code, redirectUri })` → `auth.linkIdentity`; after either, for Apple with a `code` and `appleTokenFunction` set, invokes it with `{ code, idToken, redirectUri }`, and `unlinkIdentity` of an `apple` identity with `{ revoke: true }`, failures swallowed; `unlinkIdentity(id)` → `auth.unlinkIdentity`; linking needs manual linking on (`[auth] enable_manual_linking`); `identity_already_exists` → `identityExists`, `single_identity_not_deletable` → `lastIdentity`, `insufficient_aal` (passkeys of an account with MFA, session still `aal1`) → `secondFactorRequired`. `signInWithPasskey`/`addPasskey` → `auth.signInWithPasskey`/`auth.registerPasskey` (passkeys on, `[auth.webauthn]` relying party); `listPasskeys()` → `[{ id, name: friendly_name, createdAt, lastUsedAt }]` from `auth.passkey.list()`, `removePasskey(id)` → `auth.passkey.delete({ passkeyId })`; `errorCode` maps `ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED` → `passkeyExists`, a `NotAllowedError` cause → `cancelled`. `accountExistsFunction` answers `{ exists }` for `{ email }`: rate-limit it. `codeCreatesAccount: false` keeps sign-in codes from creating accounts (`shouldCreateUser: false`), leaving them to sign-up. In Edge Functions, `eraseUser(adminClient, userId, { buckets, apple })` first, with `apple` (an `AppleKey`), `revokeAppleTokens` (POST `appleid.apple.com/auth/revoke` per kept token, then deletes the rows; `invalid_grant` = already revoked, other errors stop the erasure), then empties `<bucket>/<userId>/` recursively, then `auth.admin.deleteUser`; rows go by `on delete cascade` to `auth.users`. `appleKeyFromEnv()` → `{ teamId, keyId, privateKey }` from `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` (the `.p8`, literal `\n` ok) or `null`; `appleClientSecret(key, clientId)` → ES256 JWT, 5 minutes; `saveAppleToken(adminClient, user, { code, idToken, redirectUri }, key, { table = "apple_tokens" })` → client ID = ID token's `aud`, POST `/auth/token` (`authorization_code`, `redirect_uri` on the web only), throws unless the returned ID token's `sub` is one of the user's `apple` identities, upserts `{ user_id, client_id, refresh_token }` (table: primary key `(user_id, client_id)`, RLS on, no policies, `revoke all from anon, authenticated`).

`supabaseSecondFactor(supabase, { issuer })` is the adapter of `createSecondFactor` (authenticator apps; needs `[auth.mfa.totp]` enabled). Enforce it in SQL: `auth.jwt() ->> 'aal'` is `aal2`.

## Secrets

CLI `inglorious-supabase` (after `supabase link`, Supabase CLI 3+, passes `--yes` and `--remote=<ref>`): `secrets [NAME...]` runs `supabase secrets set --env-file` with `supabase/functions/.env` (all, or the names given), then compares `secrets list` SHA-256 fingerprints with the local values (`ok`/`DIFF`, exit 1 on a difference); `vault` upserts `project_url` and the legacy `service_role_key` (from `supabase projects api-keys`) into Vault for `pg_net` calls to functions. Values go through a 0600 temp file, never argv. `edge-imports` rewrites every `npm:@inglorious/supabase@<any>/edge` in `supabase/functions/**` (.ts/.tsx/.js/.mjs) to `^<installed version>` (Deno reads imports, not package.json; `^0.x` never reaches the next minor). `email-templates` runs `supabase config push --workdir <tmp>` on a config with only `project_id` and the `[auth.email.template.*]`/`[auth.email.notification.*]` sections (and their `content_path` files), so the hosted project's other settings stay; the CLI asks first (no `--yes`). create-app: `secrets:push`, `vault:push`, `emails:push` (with `--auth`), and `edge:check` runs `edge-imports` first.

`inglorious-supabase backup <folder> [--keep n] [--bucket name]... [--local]` saves `data.sql` (all tables, accounts included), `files/` (Storage) and `backup.json` in `<folder>/<ref>-<time>`; refuses a folder in a git repository. `restore <backup> --yes` replaces the local stack's data and files only, checks rows and fingerprints, appends the outcome to `restore-log.md`, turns off cron jobs and removes `project_url` from Vault so the copy can't reach real people; `supabase stop --no-backup && supabase start` afterwards (`db reset` can leave the files). Not in a backup: Vault, cron, functions, Auth settings.

## CAPTCHA

```javascript
import { createCaptcha, isCaptchaError } from "@inglorious/supabase";

const captcha = createCaptcha({
  siteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  element: "captcha",
  language: () => currentLocale(),
});

captcha.prepare("login");
const { error } = await supabase.auth.signInWithPassword({
  email,
  password,
  options: { captchaToken: await captcha.token("login") },
});
if (isCaptchaError(error)) showError("errors.captcha");
```

- Tokens are single use.
- Empty site key locally: tokens are `undefined`.
- Ship builds with the key before turning protection on.
- CSP: `https://challenges.cloudflare.com` in `script-src` and `frame-src`; add `localhost` hostname for Capacitor.

## Edge Functions

```ts
import "jsr:@supabase/functions-js@2/edge-runtime.d.ts";
import { STATUS_CODE } from "jsr:@std/http@1/status";
import { currentUser, env, json, serve } from "npm:@inglorious/supabase@^0.13.0/edge";
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = () => createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

serve(
  async (req) => {
    const user = await currentUser(admin(), req);
    if (!user) return json({ error: "Not signed in" }, STATUS_CODE.Unauthorized);
    return json({ id: user.id });
  },
  { fallbackError: "profile failed" },
);
```

- `serve`/`handle(handler, { fallbackError })`: CORS preflight, thrown errors become 500 `{ error }`.
- `json(body, status, headers)`, `env(name)` (throws if unset).
- `currentUser(client, req)`: from the token, or `null`.
- `callerRole`/`bearerToken`: unverified JWT role.
- `clientIp(req)`: `cf-connecting-ip`, then first `x-forwarded-for`.
- `upstreamError(service, res)`, `isLocalStack(url)` (skip paid services locally).
- `sendEmail(email, { apiKey, from })`/`sendEmails` (≤100, all or none): throw `EmailError` with `status`; email is `{ to, subject, text, html, headers }`.
