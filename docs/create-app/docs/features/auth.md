---
title: Sign-in
description: A sign-in screen and profile pages on Supabase Auth, with Google, Apple, Microsoft, Facebook, LinkedIn, GitHub, Discord, passkeys and account deletion
---

# Sign-in

| Question               | Flag                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Add sign-in?           | `--auth` / `--no-auth`                                                                         |
| How do people sign in? | `--auth-methods=password,code,google,apple,microsoft,facebook,linkedin,github,discord,passkey` |

`--auth` shows a sign-in screen instead of the app until someone signs in. It is built on [`createAuth`](https://inglorious.dev/web/featured/sign-in) from `@inglorious/web/auth` and `supabaseAuth` from [`@inglorious/supabase`](https://www.npmjs.com/package/@inglorious/supabase):

- `password`: sign in with a password, create an account confirmed with a code, and reset a forgotten password with a code.
- `code`: sign in with a code sent by email, no password; the first code creates the account.
- `google`: **Continue with Google**, in the browser and the native app; the first sign-in creates the account.
- `apple`: **Continue with Apple**, on iOS and in the browser; the Android app doesn't show it.
- `microsoft`, `facebook`, `linkedin`, `github`, `discord`: **Continue with Microsoft**, **Facebook**, **LinkedIn**, **GitHub** or **Discord**, through the provider's own page, in the browser and the native app; the first sign-in creates the account.
- `passkey`: **Sign in with a passkey**, once the person has added one with **Add a passkey**, in their [profile](#the-profile), where the account's passkeys are listed, each with **Remove**: with `--ui`, in Inglorious UI's `PasskeyList`.

Asked, create-app offers email and password and every provider, and leaves the passkey to you.

The screen asks for the email first, then for what comes next, with a button for each other way in below. With `--ui`, each step is Inglorious UI's `SignInForm`, with a `PasswordInput` that shows the password on request, and the other ways in its `SignInOptions`, under an "or". The password is on another step than the email, so a hidden field next to it gives password managers the email to save it with. Codes rather than links work in the native app too, since nobody has to open anything.

Some methods need others: a passkey is added to an account already signed in, so `passkey` needs one of the rest. With `--mobile`, `google`, `microsoft`, `facebook`, `linkedin`, `github` and `discord` need `apple` (the App Store asks an app that signs in with another company's account to offer Sign in with Apple, rule 4.8), and an app needs a method besides `apple` and `passkey`, since the Android app offers no Apple.

## The profile

With routing, signing in comes with pages of its own, under `src/views`:

- **Profile** (`/profile`, a link, or a tab on mobile): the person's name and email, **Edit your profile**, **Sign out** and **Delete account**. With `--ui` they can add a photo too, cropped and shrunk on the device, which also drops the camera's data, such as where it was taken. Until they choose a name, it is the one their provider gave.
- **Preferences** (`/preferences`), with `--i18n`, `--analytics` or `--push`: the language, sharing usage statistics, and whether push notifications reach this device, with a button to turn them on. With `--ui` and `--push`, also [which kinds of push](./push.md#choosing-what-arrives) arrive.
- **Ways to sign in** (`/ways-in`), with a provider or `passkey`: the providers connected to the account and its passkeys.

Without routing, the app bar has the account's actions, and there is no name or photo.

`supabase/migrations` makes the `profiles` table, whose rows only their owner reads and edits, and with `--ui` the public `avatars` bucket: a photo's address is known only to who reads its owner's row. To show names and photos to other people, add a policy to `profiles`. `src/main` sends the `profile` entity `load` at sign-in and `clear` at sign-out, so any page can read `api.getEntity("profile").name`. Add a column to the table, `src/api/profile` and the page for whatever else the app asks.

With `--mobile` and `--ui`, `native.ios.infoPlist` explains the camera, which iOS offers beside the photo library.

## Setup

The generated `supabase/config.toml` turns on email confirmation and sends the emails in `supabase/templates/`, which carry the codes. With the [Supabase CLI](https://supabase.com/docs/guides/cli) and Docker:

1. `supabase start` runs it locally: the emails arrive in Mailpit, which `supabase status` lists.
2. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from `supabase status`.

For the hosted project, link it, send it the three templates and their subjects with `pnpm emails:push`, which leaves its other settings alone, and deploy the function that erases accounts:

```bash
supabase link --project-ref <your project ref>
pnpm emails:push
supabase functions deploy erase-account
```

To stop bots from creating accounts, turn on CAPTCHA protection with Cloudflare Turnstile under **Authentication → Attack Protection**, and set `VITE_TURNSTILE_SITE_KEY`.

## Deleting an account

Apple and Google require apps that create accounts to delete them from inside the app. **Delete account** calls the generated `erase-account` Edge Function, which deletes the user with `eraseUser` from `@inglorious/supabase/edge`. Tables whose rows belong to a user should reference `auth.users` with `on delete cascade`; files under a folder named after the user's id go too, in the buckets listed in `USER_BUCKETS`.

## Moving on after sign-in

The `auth` entity receives `signedIn` with `{ user, isNew }` after every sign-in, whichever way it happened. Handle it to send new accounts to an onboarding page:

```js
const Auth = [
  createAuth({ adapter, methods: ["password", "code"] }),
  {
    signedIn(entity, { isNew }, api) {
      if (isNew) api.notify("#router:navigate", "/onboarding")
    },
  },
]
```

If sign-up asks for more than an email, such as a name or accepted terms, pass `codeCreatesAccount: false` to `supabaseAuth`, so a sign-in code only signs in existing accounts.

## Turning providers on

A provider's button shows only once the provider is on in Supabase, and for Google and Apple once their client ID is in `.env.local`: `createAuth` asks the adapter's `enabledProviders`, which reads Supabase Auth's public settings when the app starts. Passkeys likewise show only while they are on in Supabase. So an app can be generated with every provider, and each shows up when it is set up, or goes away when it is turned off, with no new deploy and, in the native app, no store release.

The generated `supabase/config.toml` lists them all turned off. Once a provider's keys are in `supabase/.env`, copied from `supabase/.env.example`, set `enabled = true` under its `[auth.external.*]` and restart Supabase. For the hosted project, turn it on under **Authentication → Sign In / Providers**. In the iOS app, the other providers show only along with Apple, as the App Store asks.

## Google and Apple

Both go through [`@capgo/capacitor-social-login`](https://github.com/Cap-go/capacitor-social-login), a Capacitor plugin that also works in the browser, with a popup. It hands the provider's ID token to Supabase, so `signedIn` arrives as for any other sign-in. `src/api/auth` gives the plugin the client IDs from `.env.local`:

| Variable                    | Where it comes from                                                         |
| --------------------------- | --------------------------------------------------------------------------- |
| `VITE_GOOGLE_WEB_CLIENT_ID` | Google Cloud, a **Web application** OAuth client                            |
| `VITE_GOOGLE_IOS_CLIENT_ID` | Google Cloud, an **iOS** OAuth client with the app's bundle ID (`--mobile`) |
| `VITE_APPLE_SERVICES_ID`    | Apple Developer, a Services ID with Sign in with Apple                      |

In the browser, the popup comes back to the app's own address, which Google's web client (as a JavaScript origin and a redirect URI) and Apple's Services ID (as a return URL) must list. Apple accepts no `localhost`, so Apple's web sign-in works on the deployed site only.

In the native app, Google's Android client needs the SHA-1 fingerprint of each key that signs the app, and its iOS client's URL scheme, `com.googleusercontent.apps.…`, goes in `native.urlSchemes`. Sign in with Apple's entitlement is already in `native.ios.entitlements`. `capacitor.config.ts` bundles only the providers the app offers, so Facebook's SDK, and the advertising ID permission it adds, stay out.

Supabase checks the ID tokens against the client IDs: turn on each provider under **Authentication → Sign In / Providers** with them, separated by commas (Google's web and iOS clients; Apple's Services ID and the bundle ID). Locally, `supabase/config.toml` reads them from `supabase/.env`, kept out of git.

With `--ui`, each button carries its provider's logo, in its colors, and Apple's is black on a light theme and white on a dark one, as Apple's guidelines ask. Without it, the buttons are plain, and Apple's look is up to you.

### Revoking Apple's tokens

Apple asks for an account's Sign in with Apple tokens to be revoked when the account is deleted. With `apple`, `src/api/auth` sets `appleTokenFunction: "apple-token"`: after each Apple sign-in, the generated `apple-token` Edge Function trades Apple's authorization code for a refresh token and keeps it in the `apple_tokens` table, which only the Edge Functions read, and `erase-account` revokes those tokens before deleting the account. Disconnecting Apple from the account revokes them too, through `apple-token`.

Both functions sign their calls to Apple with a Sign in with Apple key: create one under **Keys** in the Apple Developer account, with Sign in with Apple configured for the app's App ID, and download its `.p8` file, which Apple gives only once. In `supabase/functions/.env`, copied from the `.env.example` beside it, and on the hosted project with `supabase secrets set --env-file supabase/functions/.env`:

| Variable            | Value                                                   |
| ------------------- | ------------------------------------------------------- |
| `APPLE_TEAM_ID`     | The Apple Developer team's ID                           |
| `APPLE_KEY_ID`      | The key's ID                                            |
| `APPLE_PRIVATE_KEY` | The `.p8` file's contents, on one line with `\n` breaks |

Without the key, signing in with Apple still works, but no token is kept and erasing an account revokes nothing.

## Other providers

These sign in through Supabase with a redirect, so the app needs no keys of its own: each provider's developer console gives Supabase a client ID and a secret, and lists Supabase's callback, `https://<project ref>.supabase.co/auth/v1/callback` (and `http://127.0.0.1:54321/auth/v1/callback` for the local stack). In Supabase, Microsoft is the **Azure** provider and LinkedIn is **LinkedIn (OIDC)**. Locally, `supabase/config.toml` reads the keys from `supabase/.env`, as for Google and Apple.

In the browser, the page leaves for the provider and comes back to where it was, signed in. In the native app, the system browser opens and comes back to the app's own URL scheme, its id, which `native.urlSchemes` registers, so the change needs a store build. Supabase only redirects to the addresses listed under **Authentication → URL Configuration**: add the site's, such as `https://app.example.com/**`, and with `--mobile` the app's, `<app id>://**`. `supabase/config.toml` lists `http://localhost:5173/**` and the app's for the local stack.

A Facebook app signs in only its developers and testers until it is live, a LinkedIn app needs a company page and the **Sign In with LinkedIn using OpenID Connect** product, and a GitHub OAuth app takes a single callback, so the local stack needs an app of its own.

## Ways to sign in

With any provider, people signed in connect the others to their account, on the page of that name in their profile (beside **Sign out** without routing), with a switch for each in Inglorious UI's `ConnectedAccounts` with `--ui`, and then sign in with any of them. They disconnect one as long as another way in is left, and a provider account that already signs in to another account can't be connected. Supabase links accounts only with manual linking on: `supabase/config.toml` turns it on locally; for the hosted project, turn on **Allow manual linking** under **Authentication → Sign In / Providers**.

## Passkeys

People add a passkey once signed in, then sign in with it from the first screen, with Face ID, a fingerprint or the device's PIN. Supabase runs WebAuthn: `supabase/config.toml` turns passkeys on locally, with `localhost` as the relying party, so open the app on `localhost`, at any port from 5173 to 5182: Supabase takes no wildcards, so the file lists the ones Vite tries. For the hosted project, turn them on in the Auth settings, with the site's domain as relying party ID and its address as origin.

The native app shares the site's passkeys through [`@capgo/capacitor-passkey`](https://github.com/Cap-go/capacitor-passkey), which gives it the browser's WebAuthn:

1. Set `plugins.CapacitorPasskey.origin` in `capacitor.config.ts` to the site's address.
2. Set `native.ios.teamId` and `native.android.sha256`: `pnpm mobile:sync` writes `public/.well-known/apple-app-site-association` and `assetlinks.json`, as for [App Links](../mobile/app-links.md). Deploy the site so its domain serves them.
3. Android signs with the app's own origin, one for each signing key. `npx inglorious-capacitor passkey-origins` prints the site's origin and an `android:apk-key-hash:` one for each key in `native.android.sha256`: add them all to Supabase's origins.
