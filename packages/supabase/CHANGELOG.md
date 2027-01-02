# @inglorious/supabase

## 0.26.0

### Minor Changes

- An account with a second factor can be asked for it when it adds or removes a passkey, which Supabase refuses until the session has passed it.

  - `@inglorious/supabase`: `supabaseAuth` names that error `"secondFactorRequired"`, rather than `"unknown"`.
  - `@inglorious/web`: the `createAuth` entity gets `#id:secondFactorRequired` along with the error. Handle it by loading the screen of `createSecondFactor`, and show that screen while the error lasts: the renewed session clears it, and the person tries again. An app that shows every error should put the new key into words.

## 0.25.2

### Patch Changes

- `inglorious-supabase restore` says which tables the local Supabase lacks, and how to update it, when it is older than the hosted one.

## 0.25.1

### Patch Changes

- Fix `inglorious-supabase restore` when the local Supabase has internal tables that the hosted project lacks, and log what Postgres refused when a restore fails.

## 0.25.0

### Minor Changes

- Add `inglorious-supabase backup`, which saves a project's data and files, and `inglorious-supabase restore`, which loads a backup into the local stack, checks it and logs the outcome. Add `supabaseSecondFactor`, the adapter of `createSecondFactor`.

## 0.24.1

### Patch Changes

- `isNetworkError`, and so the `errorCode` of `supabaseAuth`, no longer takes an error of the Auth server, such as an email it can't send, for a missing connection

## 0.24.0

### Minor Changes

- `userFiles(client, bucket)` uploads, removes and addresses the files a user keeps in a public Storage bucket, such as their photo.

## 0.23.0

### Minor Changes

- New `sessionUser(client)`: the signed-in user from the device's session, or `null`, without the request to Auth that `auth.getUser()` makes under the session lock, which made concurrent loaders wait for each other.

## 0.22.0

### Minor Changes

- `inglorious-supabase email-templates` sends the email templates and subjects in `supabase/config.toml` to the linked project, and none of the file's other settings: it runs `supabase config push` on a config that declares only them, so the CLI shows the changes and asks first. Apps made with `create-app --auth` run it as `pnpm emails:push`, instead of pasting the templates in the dashboard.

## 0.21.0

### Minor Changes

- Passkeys follow the backend's settings like the providers do. `createAuth` asks the adapter's optional `passkeysEnabled()` and offers passkeys only once it answers `true`, so turning them off on the backend hides them with no deploy. `supabaseAuth` reads it from `passkeys_enabled` in Supabase Auth's public settings, sharing the request with `enabledProviders()`.

## 0.20.0

### Minor Changes

- Keep the Edge Functions on the installed `@inglorious/supabase`.

  - `@inglorious/supabase`: `inglorious-supabase edge-imports` points every import of `@inglorious/supabase/edge` under `supabase/functions/` at the installed version. Deno reads the imports, not `package.json`, and a caret range on a 0.x version never reaches the next minor.
  - `@inglorious/create-app`: `pnpm edge:check` runs it before checking the functions. In an app made earlier, put `inglorious-supabase edge-imports && ` at the start of the `edge:check` script.

## 0.19.0

### Minor Changes

- Revoke Apple's tokens when Apple is disconnected from an account.

  - `@inglorious/supabase`: `unlinkIdentity` of an Apple identity calls `appleTokenFunction` with `{ revoke: true }`, and `revokeAppleTokens` now also deletes the tokens it revokes. An `appleTokenFunction` written for the previous version answers `{ revoke: true }` with an error, which leaves the unlink standing: have it call `revokeAppleTokens(db, user.id, key)` for that body.
  - `@inglorious/create-app`: the generated `apple-token` function revokes the caller's tokens for `{ revoke: true }`.

- List and remove the account's passkeys.

  - `@inglorious/web`: the `createAuth` entity's `passkeys` lists the account's passkeys, as `{ id, name, createdAt, lastUsedAt }`, read with the ways in through the adapter's optional `listPasskeys` and again after `passkeyAdd`. `passkeyRemove(id)` removes one through the adapter's `removePasskey`. The success payload of `identitiesLoad` is now `{ identities, passkeys }`.
  - `@inglorious/supabase`: `supabaseAuth` adds `listPasskeys` and `removePasskey`, over `auth.passkey.list` and `auth.passkey.delete`.
  - `@inglorious/create-app`: with `passkey`, the account's passkeys are listed beside Sign out, each with a Remove button, above Add a passkey. A TypeScript app's tab bar navigates from each tab's own click, which type-checks.

## 0.18.0

### Minor Changes

- Revoke Sign in with Apple tokens when an account is erased, as Apple asks.

  - `@inglorious/web`: `createAuth` hands Apple's authorization `code`, and in a browser the `redirectUri` it was issued for, to the adapter's `signInWithIdToken` and `linkIdToken`.
  - `@inglorious/supabase`: `supabaseAuth` takes `appleTokenFunction`, an Edge Function it calls with `{ code, idToken, redirectUri }` after each Apple sign-in or link. `@inglorious/supabase/edge` adds `appleKeyFromEnv`, `appleClientSecret`, `saveAppleToken` and `revokeAppleTokens`, and `eraseUser` takes `apple`, a Sign in with Apple key, to revoke the user's kept tokens before deleting them.
  - `@inglorious/create-app`: with `--auth-methods` including `apple`, the app gets an `apple-token` Edge Function, an `apple_tokens` migration, `appleTokenFunction: "apple-token"` in `src/api/auth`, and an `erase-account` that revokes Apple's tokens once `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` are set.

## 0.17.1

### Patch Changes

- `enabledProviders` leaves out the entries of Supabase Auth's settings that aren't providers, such as anonymous sign-ins, and Supabase's old LinkedIn provider, which `"linkedin"` doesn't sign in with.

## 0.17.0

### Minor Changes

- Providers show once they are turned on.

  - `@inglorious/web`: with the adapter's optional `enabledProviders()`, `createAuth` shows a provider's button only once the backend says it is on, so turning it off there hides it with no new deploy. Google and Apple also need a client ID in their `socialLogin` options. In an iOS app that offers Apple, the other providers show only along with it, as the App Store asks.
  - `@inglorious/supabase`: `supabaseAuth` reads the providers turned on from Supabase Auth's public settings.
  - `@inglorious/create-app`: asked how people sign in, it preselects every provider, and `supabase/config.toml` lists them turned off until their keys are in `supabase/.env`. The generated README explains how to turn each one on.

## 0.16.0

### Minor Changes

- Connect more ways to sign in to an account.

  - `@inglorious/web`: `createAuth`'s entity lists the account's providers in `identities` once signed in. `identityLink(provider)` connects another one, with an ID token for Google and Apple or a redirect for the others, and `identityUnlink(id)` disconnects one. The adapter's `startRedirect` takes `{ link }` as a third argument, and linking needs `listIdentities`, `linkIdToken` and `unlinkIdentity`. New error keys: `identityExists` and `lastIdentity`.
  - `@inglorious/supabase`: `supabaseAuth` implements them with Supabase's manual linking, which has to be turned on (**Allow manual linking**, `[auth] enable_manual_linking = true` locally).
  - `@inglorious/create-app`: with any provider, the account actions show a section to connect and disconnect the providers, and `supabase/config.toml` turns on manual linking.

## 0.15.0

### Minor Changes

- Sign in with Google, Apple, Microsoft, Facebook, LinkedIn, GitHub, Discord and passkeys.

  - `@inglorious/web`: `createAuth` takes the methods `"google"`, `"apple"` and `"passkey"`, and any other provider name, such as `"microsoft"`, `"facebook"` or `"linkedin"`, which signs in with a redirect through the adapter's `startRedirect` and `finishRedirect`. It takes `socialLogin: { plugin, google, apple, callbackScheme }` (`@capgo/capacitor-social-login`) and, in a native app, `passkey: { plugin }` (`@capgo/capacitor-passkey`). New events `providerSignIn`, `redirectFinish`, `passkeySignIn` and `passkeyAdd`, the entity's `isPasskeyAdded` and the error `"passkeyExists"`. The entity's `methods` now lists only what the device can use: no Apple in an Android app, no passkeys without WebAuthn. `AppLinks` routes only `http` and `https` URLs, leaving the app's own scheme to the plugins.
  - `@inglorious/supabase`: `supabaseAuth` adds `signInWithIdToken`, `startRedirect`, `finishRedirect`, `signInWithPasskey` and `addPasskey`, and names passkey errors. Apple's name, which only the app receives, goes into the account's `full_name` metadata.
  - `@inglorious/capacitor`: `native.ios.entitlements` adds entitlements, such as Sign in with Apple's, and `native.urlSchemes` registers URL schemes on iOS and Android. With `plugins.CapacitorPasskey.origin` in the Capacitor config, `configure` writes `webcredentials` into `apple-app-site-association` and `get_login_creds` into `assetlinks.json`.
  - `@inglorious/create-app`: `--auth-methods` takes `google`, `apple`, `microsoft`, `facebook`, `linkedin`, `github`, `discord` and `passkey`, generating the buttons, the plugins' setup, the Supabase config and the README steps.

## 0.14.0

### Minor Changes

- `inglorious-supabase vault` and `secrets` need the Supabase CLI 3 or later. They pass it `--yes`, since it refuses to change a hosted project when it cannot ask, and `--remote=<ref>` in place of the deprecated `--linked` and `--project-ref`.

## 0.13.4

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance

## 0.13.3

### Patch Changes

- `onSessionChange` survives a session that can't be read. When `getSession()` rejects, as `createSecureStorage` from `@inglorious/web` now does when the Keychain or Keystore fails, nothing is reported and the read is tried again with backoff, instead of the listener never being called and `createAuth` never becoming ready. A server check that fails before the server answers keeps the session, as it does offline.

## 0.13.2

### Patch Changes

- `supabaseAuth` checks a restored session with the server before reporting its user: a session whose account was erased since, on another device or by resetting a local backend, is signed out locally instead of failing every request. A network failure keeps the session.

## 0.13.1

### Patch Changes

- The Edge Function examples import a current version of `@inglorious/supabase/edge`.

## 0.13.0

### Minor Changes

- `backendUrl` gives the backend's address as the page can reach it: on a phone running the app from a computer's dev server, a local Supabase is reached at that computer's address instead of `127.0.0.1`.

## 0.12.0

### Minor Changes

- `inglorious-supabase secrets` sets Edge Function secrets from `supabase/functions/.env` and checks them, and `inglorious-supabase vault` stores the project's URL and service role key in Vault

## 0.11.0

### Minor Changes

- `supabaseAuth` takes `codeCreatesAccount`: `false` keeps sign-in codes from creating accounts, leaving them to sign-up

## 0.10.1

### Patch Changes

- Imports and docs follow `@inglorious/web` moving its native modules under `@inglorious/web/native`.

## 0.10.0

### Minor Changes

- `supabaseAuth` signs in with an email's link (`verifyLink`) and starts the CAPTCHA of the next step early (`prepare`).

## 0.9.0

### Minor Changes

- Add `supabaseAuth`, the adapter of `createAuth` from `@inglorious/web/auth` over Supabase Auth, with CAPTCHA tokens and email codes. Add `eraseUser` to `@inglorious/supabase/edge`, which deletes a user and their files in the given Storage buckets.

## 0.8.0

### Minor Changes

- `publishLiveUpdate` deletes old bundles after publishing: it keeps the newest `keepBundles` zips, 2 by default, since the manifest points only to the latest and a failed bundle rolls back to the app's own code. A failed cleanup only warns.

## 0.7.0

### Minor Changes

- Add the `inglorious-live-update` command: `keys` makes the signing keys, `build` stamps a Vite build as a release, and `release` builds the committed code from a clean checkout, signs it and publishes it, also from a pre-push hook with `--on-push`.

## 0.6.0

### Minor Changes

- b7d4136: Add `@inglorious/supabase/live-update`, for Node: `publishLiveUpdate` zips a built app, signs it for `@capawesome/capacitor-live-update` and uploads it with its manifest to a public Storage bucket; `generateLiveUpdateKeys` makes the signing keys. `liveUpdateManifestUrl` says where the manifest is.

## 0.5.0

### Minor Changes

- Add `supabaseNativeUpdate(client)`, the adapter of `createNativeUpdate` that reads each platform's minimum build from the `app_versions` table.

## 0.4.0

### Minor Changes

- Add `createCaptcha` and `isCaptchaError`, which give Supabase Auth the Turnstile tokens its CAPTCHA protection asks for, and `clientIp` in `/edge`, which reads the caller's address from Cloudflare before anything the caller wrote.

## 0.3.0

### Minor Changes

- `isNetworkError(error)` tells a call that never reached the server from one the server refused, for PostgREST, Functions, Auth and Storage alike.

## 0.2.0

### Minor Changes

- Add `@inglorious/supabase/edge`, helpers for Edge Functions: `serve`, `handle`, `json`, `env`, `currentUser`, `callerRole`, `bearerToken`, `upstreamError`, `isLocalStack`, and `sendEmail` and `sendEmails` through Resend.

## 0.1.0

### Minor Changes

- New package: Supabase integration for Inglorious Web. `realtimeSource(client)` is a source for `withLiveReload` over Supabase Realtime. It opens one channel per table, shared by every entity that reads it. A channel joins only once the client's saved session is restored, because one joined while it is being restored stays anonymous and only receives deletes. When a channel rejoins after a dropped connection, its subscribers reload.
