---
title: Sign-in
description: "The type behind a sign-in screen: passwords, codes by email, password reset, Google, Apple, Microsoft, Facebook, LinkedIn, GitHub, Discord, passkeys and account erasure"
---

# Sign-in

`@inglorious/web/auth` is the type behind a sign-in screen. It walks from the email to a password, a new account or a code sent by email, holds the signed-in `user`, and erases the account on request, as the App Store and Google Play require of apps that create accounts. Codes rather than links work in a native app too, since nobody has to open anything.

```javascript
import { supabaseAuth } from "@inglorious/supabase"
import { createAuth } from "@inglorious/web/auth"

const adapter = supabaseAuth(supabase)

const types = {
  Auth: { ...createAuth({ adapter, methods: ["password", "code"] }), render },
}
```

`methods` lists what the screen offers: `"password"` (sign in, create an account confirmed with a code, reset a forgotten password with a code), `"code"` (sign in with a code alone, creating the account on first use), `"google"` and `"apple"` (creating the account on first use), `"passkey"` (sign in with a passkey added once signed in), and any other provider the backend signs in with a redirect, such as `"microsoft"`, `"facebook"`, `"linkedin"`, `"github"` or `"discord"`. The entity's `methods` keeps only those this device can use: Apple's sign-in isn't offered in an Android app, where the plugin isn't started with it, Google and Apple need a client ID in their `socialLogin` options, passkeys need WebAuthn in a browser and the passkey plugin in a native app, and a redirect in a native app needs `socialLogin.callbackScheme`. In a native app, a plugin counts only when the app was built with it, so a build from before it was added, running newer code from a live update, doesn't offer what needs it. With the adapter's `enabledProviders()`, resolving to the names of the providers the backend has on, the providers show only once it answers, so turning one off on the backend hides its button. `passkeysEnabled()`, resolving to whether the backend has passkeys on, does the same for passkeys. In an iOS app that offers Apple, the other providers show only along with it, as the App Store asks.

With `isCodeFirst`, and both `"password"` and `"code"`, the email leads to a code rather than a password, for people who may have no password yet, such as those an invite brings. `signInShow` moves on to the password: offer it on the code's step, and on the email's when `error` is `"rateLimited"`, since a password needs no email.

The entity's `step` says what to ask for: `"email"`, `"password"`, `"signUp"`, `"code"` or `"reset"`. Its events take what the person typed: `emailSubmit(email)`, `signInSubmit(password)`, `signUpSubmit({ password, data })`, `codeSubmit(code)`, `resetSubmit({ code, password })`, and move between steps: `signUpShow`, `signInShow`, `codeRequest`, `codeResend`, `resetRequest`, `back`. `passwordVisibilityChange(isVisible)` sets `isPasswordVisible`, which shows the step's passwords as text, as Inglorious UI's `PasswordInput` does, until the screen goes back to the email. Signed in, `signOut` and `accountEraseAsk`, then `accountErase` or `accountEraseCancel`. From the moment the entity is created, `user` follows the backend's session, signed in or out, from this tab or another. `isReady` turns true once the saved session is read: until then, render nothing rather than the sign-in screen.

Whoever signs in, by password, code, link, password reset, provider or passkey, the entity gets `signedIn` with `{ user, isNew }`, `isNew` for an account just created. Add a handler to move on:

```javascript
const types = {
  Auth: [
    createAuth({ adapter }),
    {
      signedIn(entity, { isNew }, api) {
        api.notify("#router:navigate", isNew ? "/onboarding" : "/")
      },
    },
  ],
}
```

For a page that a confirmation email's link opens, `linkSubmit({ tokenHash })` signs in with the link instead of the code. Ask for a tap first: mail scanners open links too.

`status` is `"loading"` while waiting, and `error` is a key to put into words: `"invalidEmail"`, `"invalidCode"`, `"weakPassword"`, `"invalidCredentials"`, `"accountExists"`, `"passkeyExists"`, `"identityExists"`, `"lastIdentity"`, `"secondFactorRequired"`, `"rateLimited"`, `"captcha"`, `"network"` or `"unknown"`. An account not confirmed yet goes straight to the code. `"secondFactorRequired"` comes when an account with a [second factor](#second-factor) adds or removes a passkey before this session has passed it, and the entity gets an event of the same name.

The adapter talks to the backend. `supabaseAuth` from `@inglorious/supabase` is one (with `codeCreatesAccount: false`, a code signs in existing accounts only, leaving new ones to sign-up); another backend needs `onSessionChange`, `signIn`, `signUp`, `sendCode`, `verifyCode`, `verifyLink`, `resendCode`, `sendResetCode`, `updatePassword`, `signOut`, `eraseAccount` and `errorCode`, plus `accountExists` to skip straight to the password or the new account, and `prepare(action)`, called once the next step is known (`"signIn"` or `"signUp"`), such as to solve a CAPTCHA before the person submits. Google and Apple need `signInWithIdToken(provider, { token, nonce, accessToken, name, code, redirectUri })`, resolving to `{ user, isNew }`, where Apple's `code` is its authorization code, which a backend can trade for a refresh token to revoke when the account is deleted, and `redirectUri` the address it was issued for in the browser; the other providers need `startRedirect(provider, redirectTo, { link })`, resolving to the provider's address, and `finishRedirect(callbackUrl)`, resolving to `{ user, isNew }` or `null` when the person said no; passkeys need `signInWithPasskey()` and `addPasskey()`, and listing them `listPasskeys()`, resolving to `[{ id, name, createdAt, lastUsedAt }]`, and `removePasskey(id)`; connecting providers to the account needs `listIdentities()`, `linkIdToken(provider, { token, nonce, accessToken, code, redirectUri })` and `unlinkIdentity(id)`. `errorCode` names a closed passkey prompt `"cancelled"`.

Elsewhere in the app, the requests that need the signed-in user read it from the session with `sessionUser(supabase)` from `@inglorious/supabase`, which asks the Auth server nothing. `supabase.auth.getUser()` asks it every time, under the client's session lock, so a screen whose loaders each call it waits for one round trip after another.

## Providers and passkeys

```javascript
import { CapacitorPasskey } from "@capgo/capacitor-passkey"
import { SocialLogin } from "@capgo/capacitor-social-login"

const Auth = createAuth({
  adapter,
  methods: ["password", "google", "apple", "microsoft", "passkey"],
  socialLogin: {
    plugin: SocialLogin,
    google: { webClientId, iOSClientId, redirectUrl: location.origin },
    apple: { clientId: servicesId, redirectUrl: location.origin },
    callbackScheme: "com.example.app",
  },
  passkey: { plugin: CapacitorPasskey },
})
```

`socialLogin` takes `SocialLogin` from [`@capgo/capacitor-social-login`](https://github.com/Cap-go/capacitor-social-login), which works in a native app and, with a popup, in the browser, and the options of its `initialize` for each provider; in a native app Apple starts without `redirectUrl`, which is for the browser. `providerSignIn("google")` or `providerSignIn("apple")` gets the provider's ID token, signed with the hash of a fresh nonce, and hands both to the adapter's `signInWithIdToken`, with the person's `name` when the provider tells the app: Apple does on the first sign-in only, and never puts it in its token. Closing the provider's prompt is no error: the screen stays as it was.

Any other provider, such as `providerSignIn("microsoft")`, signs in with a redirect, through the adapter's `startRedirect` and `finishRedirect`. In a browser, the page leaves for the provider and comes back to the address it left from; the entity created when the app starts again finishes signing in. In a native app, the plugin's `openAuthSession` opens the system browser, which comes back to `<callbackScheme>://auth`: register the scheme with `native.urlSchemes` from `@inglorious/capacitor`. `AppLinks` leaves such addresses to the plugin rather than routing them. Closing the system browser is no error either.

`passkeySignIn` signs in with a passkey the person picks, and `passkeyAdd`, once signed in, adds one to the account, then sets `isPasskeyAdded`. Once signed in, `passkeys` lists the account's passkeys, as `{ id, name, createdAt, lastUsedAt }`, read with the ways in and again after each change, and `passkeyRemove(id)` removes one. A device keeps one passkey per account: adding a second from it fails with `"passkeyExists"`. A browser has WebAuthn of its own; a native app needs `passkey.plugin`, `CapacitorPasskey` from [`@capgo/capacitor-passkey`](https://github.com/Cap-go/capacitor-passkey), which stands in for it. `error` is `"passkeyExists"` when the device already has a passkey for the account.

## Ways to sign in

Once signed in, `identities` lists the providers the account signs in with, as `{ id, provider, email }`. `identityLink(provider)` connects another one, the same way it signs in: Google and Apple with an ID token, the others with a redirect, which comes back to the address it left from without a new `signedIn`. `identityUnlink(id)` disconnects one. `error` is `"identityExists"` when the provider's account already signs in to another account, and `"lastIdentity"` when the backend refuses to remove the only way left in.

`create-app --auth` generates the screen, the account actions in the app bar, the Edge Function that erases accounts and the email templates; `--auth-methods=google,apple,microsoft,facebook,linkedin,github,discord,passkey` adds the buttons and the plugins.

## Second factor

`createSecondFactor` is the type behind a screen that asks for the code of an authenticator app, for the parts of an app that a sign-in alone shouldn't open, such as its administration:

```javascript
import { supabaseSecondFactor } from "@inglorious/supabase"
import { createSecondFactor } from "@inglorious/web/auth"

const types = {
  SecondFactor: [
    createSecondFactor({
      adapter: supabaseSecondFactor(supabase, { issuer: "My app" }),
    }),
    {
      verified(entity, _, api) {
        api.notify("#router:navigate", "/admin")
      },
      render,
    },
  ],
}
```

The backend refuses what the second factor protects, and the app then notifies `load`. `factor` is the person's authenticator app, `{ id }`, along with `qrCode` (an image's address), `secret` (the same as a text) and `uri` (a link that opens the app on the same phone) until its first code. `codeSubmit(code)` verifies a code, and `verified` follows once the session has its second factor. `error` is `"invalidCode"`, `"rateLimited"`, `"network"` or `"unknown"`. `reset` forgets the factor: notify it on sign-out.

The account's own changes can want it too: Supabase refuses to add or remove a passkey until the session has passed the second factor of an account that has one. The `Auth` entity then gets `secondFactorRequired`, along with the error of that name. Load the screen there, and show it in place of the page while `error` is `"secondFactorRequired"`:

```javascript
const types = {
  Auth: [
    createAuth({ adapter, methods: ["password", "passkey"] }),
    {
      secondFactorRequired(entity, _, api) {
        api.notify("#secondFactor:load")
      },
      render,
    },
  ],
}
```

With `supabaseAuth`, the code renews the session, which clears the error: the page is back, and the person tries again.

Another backend needs an adapter with `loadFactor()`, `verifyFactor(id, code)` and `errorCode(error)`.
