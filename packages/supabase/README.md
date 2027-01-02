# @inglorious/supabase

Supabase integration for Inglorious Web.

- **Realtime**: `realtimeSource` tells entities that a table changed, so that [`withLiveReload`](https://inglorious.dev/web/advanced/decorators#withlivereload) reloads them.
- **CAPTCHA**: `createCaptcha` gives Supabase Auth the [Turnstile](https://developers.cloudflare.com/turnstile/) tokens its CAPTCHA protection asks for. See [CAPTCHA](#captcha).
- **Edge Functions**: `@inglorious/supabase/edge` has the helpers every function needs, from CORS to the caller's identity and sending email. See [Edge Functions](#edge-functions).
- **Secrets**: `inglorious-supabase` sets the linked project's function secrets from `supabase/functions/.env`, and its Vault secrets. See [Secrets](#secrets).
- **Edge Function imports**: `inglorious-supabase edge-imports` points the functions' imports of `@inglorious/supabase/edge` at the installed version. See [Edge Function imports](#edge-function-imports).

## Install

```bash
pnpm add @inglorious/supabase @inglorious/web @supabase/supabase-js
```

## Realtime

```js
import { realtimeSource } from "@inglorious/supabase"
import { createClient } from "@supabase/supabase-js"
import { withLiveReload } from "@inglorious/web/decorators/with-live-reload"

export const supabase = createClient(url, publishableKey)
const live = realtimeSource(supabase)

const types = {
  MessageList: [
    MessageList,
    withLiveReload({ source: live, tables: ["messages"] }),
  ],
}
```

Each table must be in the `supabase_realtime` publication:

```sql
alter publication supabase_realtime add table public.messages;
```

### What it takes care of

Realtime is easy to get subtly wrong. `realtimeSource` handles these cases:

- **One channel per table**, shared by every entity that reads it, and closed with the last of them.
- **Restored sessions.** A channel joins only once the client's saved session is restored. One that joins while the session is still being restored, as a channel opened at boot does, joins as anonymous and stays that way. It still receives deletes, which skip RLS, but no inserts or updates.
- **Dropped connections.** When a channel joins again after losing its connection, it tells its subscribers, because whatever changed in between was missed.

Signing in and out later needs nothing: the client hands every channel the new token itself.

It says that a table changed, not how. Under RLS, a delete carries only the row's primary key, so matching changes to rows on screen is fragile. Reloading what the entity shows is not.

### Options

`realtimeSource(client, { schema })`: `schema` defaults to `"public"`.

## Reaching a local backend from a phone

On a phone, `127.0.0.1` is the phone itself. `backendUrl` gives the backend's address as the page can reach it: when the app comes from a computer's dev server over the network, as with `cap run --live-reload` or `vite --host`, a local Supabase is reached at that computer's address. A hosted backend is left alone.

```js
import { backendUrl } from "@inglorious/supabase"
import { createClient } from "@supabase/supabase-js"

export const supabase = createClient(
  backendUrl(import.meta.env.VITE_SUPABASE_URL),
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
```

`backendUrl(url, pageHost)`: `pageHost` defaults to `location.hostname`.

## Network errors

`isNetworkError(error)` tells a call that never reached the server from one the server refused. Each client reports it differently: PostgREST returns `{ message: "TypeError: Failed to fetch" }` (worded differently in every browser), Functions throws `FunctionsFetchError`, Auth `AuthRetryableFetchError`, and Storage wraps the failure in `originalError`.

```js
import { isNetworkError } from "@inglorious/supabase"

const { data, error } = await supabase.from("messages").select()
if (error) throw isNetworkError(error) ? new Error("errors.offline") : error
```

Pair it with the `NetworkStatus` sensor of `@inglorious/web` to tell people they are offline, and with `withLiveReload`, which reloads what is on screen when the connection comes back.

## The signed-in user

`sessionUser(client)` resolves to the signed-in user as the device's session holds it, or `null`. Use it on the client instead of `auth.getUser()`: that one asks the Auth server every time, under the client's session lock, so a screen whose loaders each start with it waits for their round trips one after the other. Row Level Security checks the token on every query anyway. A session that can't be refreshed, such as offline, throws its error.

```js
import { sessionUser } from "@inglorious/supabase"

const user = await sessionUser(supabase)
if (!user) throw new Error("errors.notLoggedIn")
const { data, error } = await supabase
  .from("profiles")
  .select()
  .eq("id", user.id)
  .single()
```

## A user's files

`userFiles(client, bucket)` keeps files such as a profile photo in a public Storage bucket, each user's in a folder named after their id, where `eraseUser` finds them. `upload(blob)` gives the file a name nobody can guess and resolves to its path, `remove(path)` deletes it, and `url(path)` is its public address, or `null` without a path.

```js
import { userFiles } from "@inglorious/supabase"

const avatars = userFiles(supabase, "avatars")

const path = await avatars.upload(photo)
avatars.url(path)
```

The bucket needs policies that let people insert, select and delete only under their own id, `(storage.foldername(name))[1] = auth.uid()::text`. A public bucket serves a file to whoever has its address: keep private documents in a private one.

## Sign-in

`supabaseAuth` is the adapter of `createAuth` from `@inglorious/web/auth`, over Supabase Auth: passwords, codes sent by email, password resets, Google and Apple, other providers through a redirect, passkeys, and erasing the account through an Edge Function.

```javascript
import { createCaptcha, supabaseAuth } from "@inglorious/supabase"

const captcha = createCaptcha({
  siteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  element: "captcha",
})

export const authAdapter = supabaseAuth(supabase, { captcha })
```

### What it takes care of

- **Codes**: sign-up confirmations, sign-in codes and password resets all take the 6-digit `{{ .Token }}` of Supabase's email templates. Put it in the Confirm signup, Magic Link and Reset Password templates.
- **CAPTCHA**: with `captcha`, every call that signs in or sends an email carries a Turnstile token, and the challenge of the next step starts as soon as the email check knows it. Without a site key, no CAPTCHA is asked.
- **Links**: `verifyLink` signs in with an email's `{{ .TokenHash }}`, for templates that offer a link next to the code.
- **The session**: `onSessionChange` reads the session after every Auth event, so a late event never brings back a session that is gone. A session restored from storage is checked with the server before its user is reported: if the account was erased since, on another device or by resetting a local backend, the app signs out instead of sending requests nobody can answer. Offline, the session stays. A session that can't be read, as when the Keychain or Keystore fails while the app starts, reports nothing, so the app is neither signed in nor out, and is read again shortly, waiting longer each time.
- **Google and Apple**: `signInWithIdToken` hands the provider's ID token and its nonce to `auth.signInWithIdToken`, puts the `name` Apple tells the app on the first sign-in into the account's `full_name` metadata when it has none, and tells a new account apart by its first sign-in coming within a minute of its creation. Turn the providers on in Supabase with the client IDs the tokens are issued for.
- **Other providers**: `startRedirect(provider, redirectTo)` asks `auth.signInWithOAuth` for the provider's address without going there; `"microsoft"` and `"linkedin"` stand for Supabase's `azure` (asking for the email) and `linkedin_oidc`, and any other name goes as it is. `finishRedirect(callbackUrl)` reads the tokens or the code from the address a native app came back to; in a browser, without one, it waits for the client to read the page's own. A provider the person said no to finishes with `null`. Turn the providers on in Supabase, and add the addresses they come back to under Authentication → URL Configuration.
- **Ways to sign in**: `listIdentities` lists the providers of the signed-in account, `linkIdToken` connects Google or Apple with `auth.linkIdentity`, `startRedirect(provider, redirectTo, { link: true })` connects any other one, and `unlinkIdentity(id)` disconnects one. Turn on manual linking in Supabase (**Allow manual linking**, `[auth] enable_manual_linking = true` locally).
- **Providers that are on**: `enabledProviders` reads Supabase Auth's public settings (`/auth/v1/settings`) and lists the providers turned on, so `createAuth` shows only their buttons. `passkeysEnabled` reads from the same settings whether passkeys are on, and both share one request.
- **Passkeys**: `signInWithPasskey` and `addPasskey` run Supabase's WebAuthn (`auth.signInWithPasskey`, `auth.registerPasskey`), `listPasskeys` lists the account's passkeys (`auth.passkey.list`) and `removePasskey(id)` removes one (`auth.passkey.delete`). Turn passkeys on in Supabase, with the site's domain as relying party.
- **Errors**: `errorCode` turns Supabase's error codes into the keys `createAuth` expects, network failures, CAPTCHA refusals, a passkey already on the device (`passkeyExists`), a provider account that signs in to another account (`identityExists`), the only way in left (`lastIdentity`), a change that wants the second factor first (`secondFactorRequired`, for the passkeys of an account that has one) and a closed passkey prompt (`cancelled`) included.

### Options

- `captcha`: from `createCaptcha`.
- `accountExistsFunction`: an Edge Function answering `{ exists }` for `{ email }`, so the screen skips straight to the password or to the new account. Rate-limit it: it tells anyone whether an email has an account.
- `codeCreatesAccount`: whether a sign-in code sent to an unknown email creates the account. Defaults to `true`; `false` leaves new accounts to sign-up, such as when it asks for a name or for the terms to be accepted.
- `eraseFunction`: the Edge Function that erases the caller's account. Defaults to `"erase-account"`.
- `appleTokenFunction`: an Edge Function that keeps Apple's refresh token, called after each sign-in or link with Apple that brings an authorization code, with `{ code, idToken, redirectUri }`, and with `{ revoke: true }` once Apple is disconnected from the account. A failure leaves the sign-in, link or unlink standing. Unset, no token is kept.

### Erasing accounts

`eraseUser` from `@inglorious/supabase/edge` deletes a user and their files, with a client holding the service role key:

```typescript
import {
  currentUser,
  env,
  eraseUser,
  json,
  serve,
} from "npm:@inglorious/supabase@^0.13.0/edge"
import { createClient } from "npm:@supabase/supabase-js@2"

serve(async (req) => {
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"))
  const user = await currentUser(db, req)
  if (!user) return json({ error: "Not signed in" }, 401)
  await eraseUser(db, user.id, { buckets: ["avatars"] })
  return json({ erased: true })
})
```

It empties the folder named after the user's id in each bucket, subfolders included, then deletes the user. Their rows go with them through `on delete cascade` foreign keys to `auth.users`.

### Revoking Apple's tokens

Apple asks an app that deletes accounts to revoke their Sign in with Apple tokens. Apple's ID token can't be revoked, so the refresh token its authorization code trades for is kept, in a table only the Edge Functions read:

```sql
create table public.apple_tokens (
  user_id uuid not null references auth.users (id) on delete cascade,
  client_id text not null,
  refresh_token text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, client_id)
);

alter table public.apple_tokens enable row level security;

revoke all on public.apple_tokens from anon, authenticated;
```

`saveAppleToken(db, user, { code, idToken, redirectUri }, key)` trades the code with Apple, checks that the Apple account it belongs to is one of the user's identities, and keeps the token for the client the ID token was issued to (the Services ID on the web, the bundle ID in the iOS app). The function `appleTokenFunction` names answers with it:

```typescript
serve(async (req) => {
  const key = appleKeyFromEnv()
  if (!key) return json({ error: "No Sign in with Apple key" }, 503)
  const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"))
  const user = await currentUser(db, req)
  if (!user) return json({ error: "Not signed in" }, 401)
  const { code, idToken, redirectUri, revoke } = await req.json()
  if (revoke === true) {
    await revokeAppleTokens(db, user.id, key)
    return json({ revoked: true })
  }
  await saveAppleToken(db, user, { code, idToken, redirectUri }, key)
  return json({ saved: true })
})
```

`revokeAppleTokens(db, user.id, key)` revokes the user's tokens and forgets them, and `eraseUser(db, user.id, { apple: appleKeyFromEnv() })` calls it before deleting the user; a token Apple no longer knows counts as revoked, and any other refusal stops the erasure. `appleKeyFromEnv()` reads a Sign in with Apple key, created under Keys in the Apple Developer account, from `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` (its `.p8` file's contents, with real or `\n` line breaks), and is `null` without them. `appleClientSecret(key, clientId)` is the five-minute client secret both calls to Apple sign with.

### Second factor

`supabaseSecondFactor(supabase, { issuer })` is the adapter of `createSecondFactor` from `@inglorious/web/auth`, over authenticator apps; `issuer` is the name they show. Turn them on in Authentication > Multi-Factor, and in `supabase/config.toml` for the local stack:

```toml
[auth.mfa.totp]
enroll_enabled = true
verify_enabled = true
```

A verified code raises the session to `aal2`. The screen protects nothing by itself: have the database refuse a session without it, in the policies and functions behind it:

```sql
if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
  raise exception 'second_factor_required';
end if;
```

Someone who loses their phone can't sign in to those parts until an administrator deletes the factor from the project's dashboard.

## Native app updates

`supabaseNativeUpdate(client)` is the adapter of `createNativeUpdate` from `@inglorious/web/app/update`: it reads each platform's minimum build from a table, so a release becomes mandatory with one update in the SQL editor, without a deploy.

```sql
create table public.app_versions (
  platform text primary key check (platform in ('ios', 'android')),
  min_build integer not null check (min_build >= 1),
  store_url text
);

alter table public.app_versions enable row level security;

create policy "Anyone reads the minimum app versions"
  on public.app_versions for select to anon, authenticated
  using (true);

insert into public.app_versions (platform, min_build) values ('ios', 1), ('android', 1);
```

```js
import { supabaseNativeUpdate } from "@inglorious/supabase"
import { createNativeUpdate } from "@inglorious/web/app/update"

const NativeUpdate = createNativeUpdate({
  adapter: supabaseNativeUpdate(supabase),
})
```

```sql
update public.app_versions set min_build = 7 where platform = 'android';
```

Raise a platform's minimum only once its new build is live in that store. Options: `table` (default `"app_versions"`) and `timeoutMs` (default 10 seconds).

## Live updates

`@inglorious/supabase/live-update` publishes the web code of a Capacitor app for `createLiveUpdate` from `@inglorious/web/app/live-update`. It runs in Node, from a release script.

```javascript
import {
  generateLiveUpdateKeys,
  publishLiveUpdate,
} from "@inglorious/supabase/live-update"

const { privateKey, publicKey } = generateLiveUpdateKeys()

const manifest = await publishLiveUpdate({
  dist: "dist",
  release: Math.floor(Date.now() / 1000),
  minBuild: 3,
  privateKey,
  projectUrl: "https://<ref>.supabase.co",
  serviceKey,
})
```

`publishLiveUpdate` zips `dist`, signs the zip the way `@capawesome/capacitor-live-update` checks it (RSA with SHA-256, base64), and uploads it to `bundles/<release>.zip` in a public bucket, `live-updates` by default, then `manifest.json`. Then it deletes all but the newest two zips (`keepBundles` changes how many): the manifest points only to the latest, and a bundle that fails rolls back to the app's own code, never to an older one. The previous zip stays for a device still downloading it. A failed cleanup only warns, since the update is out by then. `packLiveUpdate` does the zipping and signing alone. Keep the private key off the build server: whoever holds it can change the installed apps. The public key goes in the plugin's Capacitor config as `publicKey`.

`liveUpdateManifestUrl(projectUrl)`, from the main entry, is the manifest's URL for the app.

### The `inglorious-live-update` command

The same, ready to use from `package.json`:

```json
{
  "scripts": {
    "build:release": "inglorious-live-update build",
    "live:keys": "inglorious-live-update keys",
    "live:release": "inglorious-live-update release"
  },
  "liveUpdate": { "minBuild": 1 }
}
```

- `keys` writes the private key to `~/.config/<package name>/live-update.pem`, or to `LIVE_UPDATE_PRIVATE_KEY`, and the public key to `live-update.pub.pem` in the project.
- `build` runs `vite build` with the values in `.env` over `.env.local`, stamped as `VITE_LIVE_UPDATE_RELEASE`: the time, in seconds. Use it for store builds too, so a store build never goes back to an older bundle.
- `release` builds `HEAD` from a clean git worktree, so uncommitted changes never ship, and publishes it for builds from `liveUpdate.minBuild` up. It takes the project and its service role key from the Supabase CLI after `supabase link`, or from `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- `release --on-push`, in a pre-push hook, reads the refs git pushes on stdin and publishes only when `main` gets commits that touch the app: not `docs/`, `landing/`, `supabase/`, `.changeset/`, `.github/` or Markdown alone. Without a key it says so and lets the push through.

```sh
printf '%s\n' "$(cat)" | pnpm exec inglorious-live-update release --on-push
```

## CAPTCHA

With CAPTCHA protection on (Authentication → Attack Protection, provider Turnstile, with the widget's secret key), Supabase Auth refuses a signup, password login, magic link or confirmation resend without a valid token. `createCaptcha` makes those tokens:

```js
import { createCaptcha, isCaptchaError } from "@inglorious/supabase"

const captcha = createCaptcha({
  siteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  element: "captcha",
  language: () => currentLocale(),
})

// Once the login form shows:
captcha.prepare("login")

// On submit:
const { error } = await supabase.auth.signInWithPassword({
  email,
  password,
  options: { captchaToken: await captcha.token("login") },
})
if (isCaptchaError(error)) showError("errors.captcha")
```

`element` is where the widget goes, or its id, such as `<div id="captcha"></div>` under the form. Keep it on the page across the form's steps. The widget only shows when Turnstile needs the person to act; otherwise it solves the challenge out of sight.

### What it takes care of

- **Single use.** A token works once, so each `token(action)` gets a new one, and each widget is removed once it answers.
- **Waiting.** A challenge takes a moment. `prepare(action)` starts it while the person types; `token(action)` then uses that token if it is for the same action and younger than Turnstile's five minutes, and otherwise makes a new one.
- **The script.** Cloudflare's script loads on the first token, once per page.
- **No site key.** Without one, as on a local stack, it loads nothing and every token is `undefined`, which Supabase Auth accepts while CAPTCHA protection is off.

`isCaptchaError(error)` is true for the widget's own `CaptchaError`, whose `code` is Turnstile's, and for Supabase Auth refusing the token with `captcha_failed`.

### Turning it on

Turn on CAPTCHA protection only once every client sends tokens: apps in the stores built without the site key can no longer sign in or sign up from then on, though sessions already open carry on.

- The content security policy needs `https://challenges.cloudflare.com` in `script-src` and `frame-src`.
- The widget's hostnames in Cloudflare need the site's domain, plus `localhost` for Capacitor apps, which run there.

## Secrets

The `inglorious-supabase` command sets a linked project's secrets (after `supabase link`), with the Supabase CLI, version 3 or later:

```json
{
  "scripts": {
    "secrets:push": "inglorious-supabase secrets",
    "vault:push": "inglorious-supabase vault"
  }
}
```

- `inglorious-supabase secrets` sets the Edge Function secrets in `supabase/functions/.env`, then reads back the fingerprints Supabase keeps of them and prints `ok` or `DIFF` for each, failing on a difference. Name some to set only those: `inglorious-supabase secrets FCM_SERVICE_ACCOUNT`.
- `inglorious-supabase vault` stores `project_url` and the legacy `service_role_key` in Vault, for SQL that calls Edge Functions with `pg_net`, such as a trigger that sends a push. The key comes from the Supabase CLI's login, so it is never written down.

Both write the values to a private temporary file for the Supabase CLI, never to its arguments, and delete it afterwards. Running either is the confirmation the CLI asks for before it changes a hosted project: they pass it `--yes`.

### Email templates

The local stack reads the email templates through `supabase/config.toml`, and `supabase config push` would send the hosted project every other setting of that file too, such as the local Site URL. `inglorious-supabase email-templates` sends only the `[auth.email.template.*]` and `[auth.email.notification.*]` sections, with the files their `content_path` names: it runs `supabase config push` on a config that declares nothing else, so the CLI shows the changes and asks before applying them.

```json
{
  "scripts": {
    "emails:push": "inglorious-supabase email-templates"
  }
}
```

### Edge Function imports

Deno reads the version of `@inglorious/supabase/edge` from each import, not from `package.json`, and a caret range on a 0.x version, such as `^0.18.0`, never reaches the next minor. `inglorious-supabase edge-imports` points every import of it under `supabase/functions/`, shared files included, at the installed version, and lists the files it changed. Run it after updating the package, as part of checking the functions, then deploy the ones it changed:

```json
{
  "scripts": {
    "edge:check": "inglorious-supabase edge-imports && cd supabase/functions && deno check */index.ts && deno lint"
  }
}
```

## Backups

`inglorious-supabase backup <folder>` saves a copy of the linked project (after `supabase link`) in a new folder of `<folder>`, named after the project and the time. It needs Docker, which the Supabase CLI dumps the database with:

- `data.sql`: the rows of every table, accounts included, from `supabase db dump --data-only`.
- `files/<bucket>/`: the files in Storage, which a database dump leaves out.
- `backup.json`: the date, the last migration, the rows of each table and the fingerprint of each file.

```bash
inglorious-supabase backup ~/Backups/my-app --keep 14 --bucket avatars
```

`--keep <n>` then deletes this project's older copies and nothing else in the folder; `--bucket <name>`, repeatable, saves only the files of those buckets; `--local` copies the local stack. A copy gets its name only once complete, so one that fails leaves nothing behind and deletes nothing. A backup holds people's data: its files are readable by their owner only, and a folder inside a git repository is refused.

`inglorious-supabase restore <backup> --yes` proves that a backup works. It replaces **all the data and files of the local stack**, never those of a hosted project, then checks every table's rows and every file's fingerprint, and adds the date and outcome to `restore-log.md`, next to the backup. The local stack must have the backup's migrations and a Supabase as recent as the hosted one: `supabase link`, `supabase stop` and `supabase start` bring it up to date; when the restore fails halfway through the data, the database stays as it was.

The restored copy has real people in it, so it can't reach them by itself: the restore turns off the cron jobs and deletes `project_url` from Vault, which the database calls Edge Functions with. Your app's own calls to Edge Functions still work, and an Edge Function with real keys still sends. Run `supabase stop --no-backup` and then `supabase start` when done: they delete the data, files included, and bring both back. `supabase db reset` can leave the files behind.

A backup has no Vault secrets, cron jobs, Edge Functions or Auth settings: the migrations, `inglorious-supabase vault`, `secrets` and `email-templates`, and a deploy bring them back to a new project.

## Edge Functions

`@inglorious/supabase/edge` is for functions running on Supabase's Deno runtime. It imports nothing, supabase-js included, so a function pays only for what it uses:

```ts
import {
  currentUser,
  env,
  json,
  serve,
} from "npm:@inglorious/supabase@^0.13.0/edge"
import { createClient } from "npm:@supabase/supabase-js@2"

const admin = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"))

serve(
  async (req) => {
    const user = await currentUser(admin(), req)
    if (!user) return json({ error: "Not signed in" }, 401)
    return json({ id: user.id })
  },
  { fallbackError: "Could not load the profile" },
)
```

- `serve(handler, { fallbackError })` and `handle(handler, options)`: answer the CORS preflight, and turn a thrown error into `{ error }` with status 500 and CORS headers, so the browser reads the message instead of a CORS failure. `serve` calls `Deno.serve`; `handle` returns the wrapped handler, for tests.
- `json(body, status, headers)`: a JSON response with CORS headers.
- `env(name)`: an environment variable that must be set. It throws, naming it, when it is not.
- `currentUser(client, req)`: the signed-in caller, from their access token and never from the body. Pass a client with the service role key.
- `callerRole(req)` and `bearerToken(req)`: the token's `role` claim, such as `"service_role"` for a call from the database, and the token itself. The role is read without checking the signature, which the platform checks before the function runs unless `verify_jwt` is off. Only the legacy JWT keys carry a role; `sb_secret_` keys do not.
- `upstreamError(service, res)`: an error for a failed call to another API, with the first 200 characters of its answer.
- `clientIp(req)`: the caller's IP address, for limits per address, or `null`. It reads Cloudflare's `cf-connecting-ip`, which fronts hosted Supabase, before the first `x-forwarded-for` entry, which the caller writes: a limit keyed on that entry is one anyone can skip.
- `isLocalStack(url)`: whether `SUPABASE_URL` is the local stack's, to skip outside services in development.

### Email

`sendEmail(email, { apiKey, from })` sends one email through [Resend](https://resend.com); `sendEmails(emails, { apiKey, from })` sends up to 100 in a single request, so a rate limit never splits them: they go out or fail together. Either throws an `EmailError` whose `status` is Resend's, where 429 means the rate or daily limit was reached. An email is `{ to, subject, text, html, headers }`; `headers` can carry `List-Unsubscribe`.

```ts
import {
  env,
  isLocalStack,
  sendEmail,
} from "npm:@inglorious/supabase@^0.13.0/edge"

if (!isLocalStack(env("SUPABASE_URL"))) {
  await sendEmail(
    { to: "ada@example.com", subject: "Welcome", text: "Hello!" },
    { apiKey: env("RESEND_API_KEY"), from: "App <hello@example.com>" },
  )
}
```
