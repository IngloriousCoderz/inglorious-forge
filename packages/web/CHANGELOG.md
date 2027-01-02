# @inglorious/react-store

## 6.47.0

### Minor Changes

- An account with a second factor can be asked for it when it adds or removes a passkey, which Supabase refuses until the session has passed it.

  - `@inglorious/supabase`: `supabaseAuth` names that error `"secondFactorRequired"`, rather than `"unknown"`.
  - `@inglorious/web`: the `createAuth` entity gets `#id:secondFactorRequired` along with the error. Handle it by loading the screen of `createSecondFactor`, and show that screen while the error lasts: the renewed session clears it, and the person tries again. An app that shows every error should put the new key into words.

## 6.46.0

### Minor Changes

- Add `isCodeFirst` to `createAuth`, which leads from the email to a code rather than a password, and `createSecondFactor`, the type behind a screen that asks for the code of an authenticator app. Add `totpCode` to `@inglorious/web/test`, which plays the authenticator app in a test.

## 6.45.1

### Patch Changes

- `createAuth` opens the prompt of Google or Apple within the tap, which Safari asks of a popup, and a provider whose script is blocked no longer stops the others in a browser

## 6.45.0

### Minor Changes

- The entity of `createPushPrompt` has a `permission`, what the device allows, for a preferences page to show; `pushCheck` reads it again.

## 6.44.1

### Patch Changes

- Follow a store reset, such as the one from Redux DevTools: `Router` reads the current route again, and `createLocalNotifications` answers each tap once. Its entity now lets go of the plugin when it is destroyed, and in a browser cancels its reminders
- Updated dependencies
  - @inglorious/store@12.11.2

## 6.44.0

### Minor Changes

- Add the `Clock` type in `@inglorious/web/clock`: it keeps the time in the store and broadcasts `clockTick` at the interval you choose.

## 6.43.2

### Patch Changes

- `createSecureStorage` reads each key from the Keychain or Keystore once and then serves it from memory. Supabase reads the session before every request, and on Android a StrongBox-backed key made each read slow, so a signed-in app was slow to start.

## 6.43.1

### Patch Changes

- `createAuth` no longer starts Apple in the Android app: the social login plugin refused to start without its redirect, so Google failed too.

## 6.43.0

### Minor Changes

- `createAuth` keeps whether the step's passwords show as text: `isPasswordVisible`, set by `passwordVisibilityChange(isVisible)` and back to `false` whenever the screen starts over from the email. It fits Inglorious UI's `PasswordInput`.

## 6.42.0

### Minor Changes

- Passkeys follow the backend's settings like the providers do. `createAuth` asks the adapter's optional `passkeysEnabled()` and offers passkeys only once it answers `true`, so turning them off on the backend hides them with no deploy. `supabaseAuth` reads it from `passkeys_enabled` in Supabase Auth's public settings, sharing the request with `enabledProviders()`.

## 6.41.1

### Patch Changes

- Sign in with Apple works in iOS apps: `createAuth` starts the social login plugin's Apple provider without `redirectUrl` in a native app, where the plugin would post Apple's answer to that address instead of returning it.

## 6.41.0

### Minor Changes

- `createAuth` offers, in a native app, only the methods whose plugin the app was built with: an app built before `@capgo/capacitor-social-login` or `@capgo/capacitor-passkey` was added, running newer code from a live update, no longer shows sign-in buttons that fail. In a native app, passkeys now always need the passkey plugin, since the web view's own WebAuthn doesn't work there.
- List and remove the account's passkeys.

  - `@inglorious/web`: the `createAuth` entity's `passkeys` lists the account's passkeys, as `{ id, name, createdAt, lastUsedAt }`, read with the ways in through the adapter's optional `listPasskeys` and again after `passkeyAdd`. `passkeyRemove(id)` removes one through the adapter's `removePasskey`. The success payload of `identitiesLoad` is now `{ identities, passkeys }`.
  - `@inglorious/supabase`: `supabaseAuth` adds `listPasskeys` and `removePasskey`, over `auth.passkey.list` and `auth.passkey.delete`.
  - `@inglorious/create-app`: with `passkey`, the account's passkeys are listed beside Sign out, each with a Remove button, above Add a passkey. A TypeScript app's tab bar navigates from each tab's own click, which type-checks.

## 6.40.1

### Patch Changes

- Keep functions out of attributes, where a Content Security Policy blocks them as inline event handlers.

  - `@inglorious/web`: `spread()` sets a function only as a property of the element, never as an attribute.
  - `@inglorious/ui`: `BottomNavigation` no longer spreads `onChange` onto its `<nav>`, and `List` no longer spreads `onItemClick`, `onItemToggle` and `toggleLabel` onto its list.

## 6.40.0

### Minor Changes

- Revoke Sign in with Apple tokens when an account is erased, as Apple asks.

  - `@inglorious/web`: `createAuth` hands Apple's authorization `code`, and in a browser the `redirectUri` it was issued for, to the adapter's `signInWithIdToken` and `linkIdToken`.
  - `@inglorious/supabase`: `supabaseAuth` takes `appleTokenFunction`, an Edge Function it calls with `{ code, idToken, redirectUri }` after each Apple sign-in or link. `@inglorious/supabase/edge` adds `appleKeyFromEnv`, `appleClientSecret`, `saveAppleToken` and `revokeAppleTokens`, and `eraseUser` takes `apple`, a Sign in with Apple key, to revoke the user's kept tokens before deleting them.
  - `@inglorious/create-app`: with `--auth-methods` including `apple`, the app gets an `apple-token` Edge Function, an `apple_tokens` migration, `appleTokenFunction: "apple-token"` in `src/api/auth`, and an `erase-account` that revokes Apple's tokens once `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` are set.

## 6.39.0

### Minor Changes

- Providers show once they are turned on.

  - `@inglorious/web`: with the adapter's optional `enabledProviders()`, `createAuth` shows a provider's button only once the backend says it is on, so turning it off there hides it with no new deploy. Google and Apple also need a client ID in their `socialLogin` options. In an iOS app that offers Apple, the other providers show only along with it, as the App Store asks.
  - `@inglorious/supabase`: `supabaseAuth` reads the providers turned on from Supabase Auth's public settings.
  - `@inglorious/create-app`: asked how people sign in, it preselects every provider, and `supabase/config.toml` lists them turned off until their keys are in `supabase/.env`. The generated README explains how to turn each one on.

## 6.38.1

### Patch Changes

- - `@inglorious/web`: when `createAuth` fails to start the social login plugin, for example because the page's content security policy blocks a provider's script or the device is offline, the next Google or Apple sign-in starts it again instead of failing until the page reloads.
  - `@inglorious/create-app`: the generated README no longer asks for Google's client secret, which an ID token doesn't need.

## 6.38.0

### Minor Changes

- Connect more ways to sign in to an account.

  - `@inglorious/web`: `createAuth`'s entity lists the account's providers in `identities` once signed in. `identityLink(provider)` connects another one, with an ID token for Google and Apple or a redirect for the others, and `identityUnlink(id)` disconnects one. The adapter's `startRedirect` takes `{ link }` as a third argument, and linking needs `listIdentities`, `linkIdToken` and `unlinkIdentity`. New error keys: `identityExists` and `lastIdentity`.
  - `@inglorious/supabase`: `supabaseAuth` implements them with Supabase's manual linking, which has to be turned on (**Allow manual linking**, `[auth] enable_manual_linking = true` locally).
  - `@inglorious/create-app`: with any provider, the account actions show a section to connect and disconnect the providers, and `supabase/config.toml` turns on manual linking.

## 6.37.0

### Minor Changes

- Sign in with Google, Apple, Microsoft, Facebook, LinkedIn, GitHub, Discord and passkeys.

  - `@inglorious/web`: `createAuth` takes the methods `"google"`, `"apple"` and `"passkey"`, and any other provider name, such as `"microsoft"`, `"facebook"` or `"linkedin"`, which signs in with a redirect through the adapter's `startRedirect` and `finishRedirect`. It takes `socialLogin: { plugin, google, apple, callbackScheme }` (`@capgo/capacitor-social-login`) and, in a native app, `passkey: { plugin }` (`@capgo/capacitor-passkey`). New events `providerSignIn`, `redirectFinish`, `passkeySignIn` and `passkeyAdd`, the entity's `isPasskeyAdded` and the error `"passkeyExists"`. The entity's `methods` now lists only what the device can use: no Apple in an Android app, no passkeys without WebAuthn. `AppLinks` routes only `http` and `https` URLs, leaving the app's own scheme to the plugins.
  - `@inglorious/supabase`: `supabaseAuth` adds `signInWithIdToken`, `startRedirect`, `finishRedirect`, `signInWithPasskey` and `addPasskey`, and names passkey errors. Apple's name, which only the app receives, goes into the account's `full_name` metadata.
  - `@inglorious/capacitor`: `native.ios.entitlements` adds entitlements, such as Sign in with Apple's, and `native.urlSchemes` registers URL schemes on iOS and Android. With `plugins.CapacitorPasskey.origin` in the Capacitor config, `configure` writes `webcredentials` into `apple-app-site-association` and `get_login_creds` into `assetlinks.json`.
  - `@inglorious/create-app`: `--auth-methods` takes `google`, `apple`, `microsoft`, `facebook`, `linkedin`, `github`, `discord` and `passkey`, generating the buttons, the plugins' setup, the Supabase config and the README steps.

## 6.36.0

### Minor Changes

- `appUrl(path, nativeOrigin)` from `@inglorious/web/app` builds a link others can open: on the page's origin in a browser, on the App Links domain in a native app, whose own origin is local. The Vite config of new apps sets `import.meta.env.VITE_APP_URL` from `native.appLinks.domain`; in an existing app, add to `define` in `vite.config.js`:

  ```js
  "import.meta.env.VITE_APP_URL": JSON.stringify(
    native?.appLinks?.domain ? `https://${native.appLinks.domain}` : "",
  ),
  ```

  reading `native` from `package.json` next to `version`.

- `@inglorious/web/link-preview`: `isPreviewAgent(userAgent)` tells a link-preview fetcher from a browser, and `previewPage(preview)` writes the page of Open Graph and Twitter meta tags it reads, for an app rendered in the browser that answers them from a middleware
- `createShare` takes `onResult(result, api)` and `onError(error, api)`, which hear how the latest share ended: for a toast when a link was copied, which nothing else on screen shows

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.15.0
  - @inglorious/store@12.11.1

## 6.35.0

### Minor Changes

- Add the `AudioPlayer` device type: plays a track through an `<audio>` element, keeps playback state in the store, tells when the browser blocks playback before a tap, and shows the track on the lock screen through the Media Session API. `downloadAudio` downloads a file whole into a `blob:` URL to play, for files behind a header

## 6.34.1

### Patch Changes

- Match routes whatever their trailing slash and hash, and leave links to a section of the current page to the browser

## 6.34.0

### Minor Changes

- Modules that belong to a family are grouped in its folder, and the subpaths follow. **Breaking**, released as a minor on purpose (the package has a single user). At the root of `src` stay the entry (`index.js`, what `@inglorious/web` resolves to) and the features that stand on their own: `router`, `form`, `auth`, `analytics`, `push`, `places`, whose subpaths do not change. Change imports as follows:
  - `@inglorious/web/native` → `@inglorious/web/app`, and `@inglorious/web/native/*` → `@inglorious/web/app/*` (`app-links`, `back-button`, `live-update`, `system-bars`, `update`)
  - `@inglorious/web/pwa` → `@inglorious/web/app/pwa` (the installed app, native or PWA, as in the docs' "Native App and PWA")
  - `@inglorious/web/hydrate`, `/static` → `@inglorious/web/rendering/hydrate`, `/rendering/static`
  - Unchanged: `@inglorious/web`, `router`, `form`, `auth`, `analytics`, `push`, `places`, `directives/*`, `decorators/*`, `device/*`, `test`.
- New `pixelSprite(rows, palette, { class, label })` from `@inglorious/web/rendering/pixel-sprite`, from the edge_case hackathon game: pixel art written as text (one string per row, one character per palette colour) as an inline `<svg>`, one `<rect>` per run of colour in a `viewBox` of one unit per pixel, with `shape-rendering="crispEdges"`. Sized with CSS; colours can be CSS variables. Decorative (`aria-hidden`) unless given a `label`.

## 6.33.0

### Minor Changes

- New `spread` directive, from `@inglorious/web/directives/spread`, for components that take props they don't know in advance: `` html`<a class="link" ${spread(rest)}>` ``. Lowercase props with a string, number or boolean value become attributes, so they are in server-rendered markup too. Every prop is also applied in the browser, including properties and style objects. To make this possible, `html`, `svg` and `staticHtml` from `@inglorious/web` now wrap lit-html's tags. Templates without a spread are passed to lit-html as they are.

## 6.32.0

### Minor Changes

- `@inglorious/web/places`: `createPlaceSearch({ adapter })` turns a `Combobox` from `@inglorious/ui` into a place search, debounced, with only the latest answer shown, and `photonPlaces()` is its adapter over Photon (OpenStreetMap, free, no key).

## 6.31.6

### Patch Changes

- `FormFieldChangePayload` takes no type parameter: it never used the one it had.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.9.4
  - @inglorious/utils@5.4.4

## 6.31.5

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/store@12.9.3
  - @inglorious/utils@5.4.3

## 6.31.4

### Patch Changes

- Type `createDevtools`'s options and the `connect`, `disconnect` and `send` it returns, the `api` of OpenUI's `render` and of `withRealtime`'s `create`, and the router's unused `init` and `popstate` payloads as `void`. An untyped store's `types` take behavior functions, through the new `AnyBehavior`. `withDebounce`, `withThrottle`, `withErrorBoundary` and `withLiveReload` keep the types of what they wrap; the error boundary's `error` is `unknown`
- Updated dependencies
- Updated dependencies
  - @inglorious/utils@5.4.2
  - @inglorious/store@12.9.2

## 6.31.3

### Patch Changes

- `createSecureStorage` reads `null` only for a key that isn't saved. A saved secret that the Keychain or Keystore fails to read now rejects instead of reading as `null`, which Supabase took as signed out, ending a valid session.

## 6.31.2

### Patch Changes

- createAnalytics stops asking for consent once a storage that answers later, such as Capacitor Preferences, brings back a kept answer, and measures again after a kept yes.

## 6.31.1

### Patch Changes

- Storage defaults to the browser's `localStorage` only (`window.localStorage`), never Node's: during an SSX build or a server render, `withStorage`, the i18n locale, `createNativeStorage`'s browser fallback and the `readJSON`/`writeJSON` helpers keep nothing instead of sharing Node's process-wide store between requests, and Node 26 no longer warns that `--localstorage-file` was not provided.
- Updated dependencies
  - @inglorious/utils@5.4.1
  - @inglorious/store@12.9.1

## 6.31.0

### Minor Changes

- An app runs before its Firebase project exists. In a browser, `firebasePush` and `firebaseAnalytics` are unsupported until the web app's config is filled in, so Firebase never starts and fails no more on its first call. Analytics adapters can now have `isSupported()`: when it says `false`, `createAnalytics` never shows the consent prompt and never calls the adapter.
- `createGeolocation` accepts `Geolocation` from `@capacitor/geolocation` without a cast: a plugin may leave the optional readings out, and the entity stores them as `null`. `withLiveReload<TEntity, TApi>` takes the app's api type, so `payload` and `isLive` read its entities with their types.

## 6.30.0

### Minor Changes

- The `watch*` functions are entity types: `Keyboard`, `createAppLinks`, `createBackButton`, `createSystemBars` and `createPwaUpdate` replace `watchKeyboard`, `watchAppLinks`, `watchBackButton`, `watchSystemBars` and `watchPwaUpdate`; `createNativeUpdate` and `createLiveUpdate` take the Capacitor plugins and watch from `create`; `createAuth` follows the session from `create`, replacing `watchAuth`. `mount` resolves to the unsubscribe function and documents `hydrate`. `create-app` registers the types in the store it generates.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.7.0

## 6.29.0

### Minor Changes

- `createBiometrics({ plugin })` in `@inglorious/web/device/biometrics`, the type behind "unlock with Face ID" (`isAvailable`, `biometryType`, and `verify` resulting in `"verified"` or `"cancelled"`), and `createSecureStorage({ plugin })` in `@inglorious/web/device/storage`, a storage in the Keychain or Keystore: both through `@capgo/capacitor-native-biometric`, with `localStorage` for secrets in a browser.
- `@inglorious/web/device/*` holds what the phone or browser can sense or do: the sensors (`compass`, `element-size`, `geolocation`, `media-query`, `network-status`, `page-visibility`, previously under `sensors`), `haptics`, `share`, `local-notifications`, `biometrics`, `keyboard`, and `storage` with `createNativeStorage` and `createSecureStorage`. `@inglorious/web/native/*` keeps what exists because the app is native: `isNative`, `app-links`, `back-button`, `system-bars`, `update` and `live-update`. Update the imports; nothing else changes.
- `createLocalNotifications({ plugin, onTap })` in `@inglorious/web/device/local-notifications`: reminders scheduled for a given time, through `@capacitor/local-notifications` in a native app (shown even when it's closed) and the Notification API in a browser (while the page is open), with `permission`, `localNotificationsAsk`, `localNotificationSchedule`, `localNotificationCancel`, and taps that navigate to the reminder's `url`.
- Geolocation and compass answer to their own entity (`#id:geolocationSuccess`, `#id:compassHeadingChange`, ...) instead of broadcasting to every entity, and keep their watches and listeners outside the entity. `Geolocation` becomes `createGeolocation({ plugin })`, using `@capacitor/geolocation` in a native app so iOS asks once; `watchId` is gone. Compass no longer writes to the entity after its permission request resolves.

## 6.28.0

### Minor Changes

- The modules that act in a native app, or use a Capacitor plugin there, move under `native`: `@inglorious/web/native` (was `mobile`), `native/app-links`, `native/back-button`, `native/system-bars`, `native/live-update`, `native/update` (was `native-update`), `native/haptics` and `native/share`. Update the imports; nothing else changes.

## 6.27.1

### Patch Changes

- In a browser, `createNativeStorage` looks `localStorage` up at each call rather than once when created, so storage set up later, as in tests, is the one used.
- Updated dependencies
  - @inglorious/store@12.6.1

## 6.27.0

### Minor Changes

- `createNativeStorage({ plugin })` in `@inglorious/web/mobile`: a storage for `withStorage` backed by Capacitor Preferences in the native app, and `localStorage` itself in a browser. It also serves as Supabase's `auth.storage`.

### Patch Changes

- The README's entry points name `@inglorious/web/sensors/geolocation` and `@inglorious/web/sensors/compass`, which exist, instead of paths that don't.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.6.0
  - @inglorious/utils@5.4.0

## 6.26.2

### Patch Changes

- The README's route guard keeps the user it is told of by `sessionChange`, so a sign-in followed by navigation in the same update is not sent back to `/login`; its test example now exercises the guard.

## 6.26.1

### Patch Changes

- `createShare`, `createAuth`, `createNativeUpdate` and `createPushPrompt` typecheck as a store type on their own: their declarations list the lifecycle events of their requests instead of accepting any handler, which a typed store refused.

## 6.26.0

### Minor Changes

- `createAnalytics` and `createPushPrompt` no longer touch storage: the consent and the new `isDeclined` live on the entity alone, and an app keeps them between visits with `withStorage` from `@inglorious/store/storage`. The `consentKey` and `declineKey` options are gone.
- Add `@inglorious/web/share`: `createShare({ plugin })` shares a link, a text or a file through the system's sheet in a native app (`@capacitor/share`), downloads files in a browser, else uses the browser's share sheet, else copies the link. The entity keeps the outcome, `"cancelled"` included.

### Patch Changes

- Updated dependencies
  - @inglorious/store@12.5.0

## 6.25.0

### Minor Changes

- `createAuth` notifies `#id:signedIn` with `{ user, isNew }` after every sign-in, signs in with an email's link through `linkSubmit({ tokenHash, purpose })` and the adapter's `verifyLink`, and calls the adapter's optional `prepare(action)` as soon as the email check knows the next step.

## 6.24.1

### Patch Changes

- `withDebounce` and `withThrottle` run the handlers they let through in an update of their own, through the `<handler>Debounced` and `<handler>Throttled` events. A debounced or trailing call that changed its entity used to change the state in place, so the screen didn't update until the next event.

## 6.24.0

### Minor Changes

- Add `@inglorious/web/auth`: `createAuth({ adapter, methods })` is the type behind a sign-in screen, with a password, a code sent by email or both, password reset, sign-out and account erasure, and `watchAuth` keeps its `user` in step with the session.

### Patch Changes

- `haptics.use(Haptics)` typechecks with `Haptics` from `@capacitor/haptics`, whose options take its own enums.
- Updated dependencies
  - @inglorious/store@12.4.0

## 6.23.1

### Patch Changes

- `watchKeyboard` sets `iw-keyboard-open` where the page shrinks for the keyboard too, as in an Android app, so bottom navigation steps aside there as well. `--iw-keyboard-height` stays `0px` in that case.

## 6.23.0

### Minor Changes

- Add `@inglorious/web/keyboard`: `watchKeyboard()` sets `--iw-keyboard-height` and the `iw-keyboard-open` class while the on-screen keyboard covers the page, from the visual viewport, in browsers and native apps. Add `@inglorious/web/haptics`: `haptics.selection()`, `impact()` and `notification()`, through `@capacitor/haptics` once handed over with `haptics.use(Haptics)`, otherwise vibrating where the browser can. Each call returns whether it played.

## 6.22.0

### Minor Changes

- `watchSystemBars` (`@inglorious/web/system-bars`) keeps the status and navigation bars of a Capacitor app readable: it sets their style from the app's own `color-scheme` and follows theme changes, so a light app on an Android phone in dark mode no longer gets white icons on a white page.

## 6.21.0

### Minor Changes

- Add `@inglorious/web/back-button`: `watchBackButton(App, { rootPaths })` makes Android's back button and back gesture close the app on a root path or with no history left, and go back in history everywhere else.

## 6.20.0

### Minor Changes

- b7d4136: Add `@inglorious/web/live-update`: `watchLiveUpdate` keeps a Capacitor app on its latest published web code with `@capawesome/capacitor-live-update`, downloading a newer bundle made for the installed build and applying it on the next trip to the background, and `createLiveUpdate` offers it meanwhile.

## 6.19.0

### Minor Changes

- `@inglorious/web/app-links` opens Universal Links and App Links in the router: `watchAppLinks(App, store)` sends the router to the link that started a native app, and to links that arrive while it runs.

  `create-app --mobile` generates `public/.well-known/apple-app-site-association` and, with routing, calls `watchAppLinks`. The README lists the steps left to the developer: the Team ID, the Associated Domains capability, and serving the file as JSON.

## 6.18.0

### Minor Changes

- Add `@inglorious/web/native-update`: `createNativeUpdate({ adapter })` blocks a native build older than the platform's minimum, and `watchNativeUpdate(App, store)` checks the installed build at launch and on every resume.

## 6.17.0

### Minor Changes

- - Typed events: `Api`, `Store` and `createStore` take the app's events as a third type argument, read from the types' own declarations with `EventsOf<CounterType | LabelType>`. `notify` then checks the event's name, after any target (`` `#${entity.id}:add` ``), and its payload. The store's own events are always allowed, and a typed api is still an `Api`. Without the argument nothing changes.
  - `defineType<Entity, AppApi>()({ ... })` checks a behavior member by member, so a template's sub-renderers can take props: `render(props, api)` takes the entity as its props, a sub-renderer `renderX(props, ownProps, api)` keeps the types it declares, and every other member is a handler, whose entity and api are inferred.
  - `@inglorious/web` re-exports the store's `Api` interface instead of aliasing it, so an app can tell its api the events of types whose handlers take that same api, and `mount` gives a typed store's events to the root render.

### Patch Changes

- Updated dependencies
  - @inglorious/store@12.3.0

## 6.16.0

### Minor Changes

- Lazy routes register every export of the module that an entity is of, such as a page's grid and form, and route to the default export, or else to the first export that renders. The router entity has `loadingPath` while loading. Navigating again to a path that is loading no longer loads and opens it twice, and navigating elsewhere while a route loads no longer gets pulled back once it arrives.

### Patch Changes

- The Form type cancels only the clicks of buttons that would submit or reset a form without saying so. It used to cancel every non-submit button's click in the document, which stopped a `commandfor` button such as Menu's trigger from opening its popover.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.2.0

## 6.15.0

### Minor Changes

- `withLiveReload` also reloads every live entity when the browser comes back online.

## 6.14.1

### Patch Changes

- `NavigatePayload` declares `force`

## 6.14.0

### Minor Changes

- Add `pageRouteChange({ select, open, close })` to `@inglorious/web/router`, a `routeChange` handler that opens a page entity when the route resolves to it and closes it otherwise, and `safePath(value)`, which keeps a return path only if it stays on the site.

## 6.13.1

### Patch Changes

- Type declarations that now match what the code does. In UI: `Flex` takes `className` and any other property it sets on the element, and `element` is any HTML tag; `children` everywhere they are rendered as is is a new `Renderable` (arrays, `nothing` and `when()`'s results included); `icon` and `iconAfter` on `Input`, `IconButton`, `ButtonGroup` and `Chip` take a template; `IconButton` takes everything `Button` does; `onClick` receives the event; Combobox declares `filterOptions`, `formatOption`, `getOptionLabel`, `getOptionValue` and `isOptionSelected`. In Web: Form's payloads lose `entityId`, which was never read, `reset` takes only the entity, and `withLiveReload` now fits a type array in a typed store.
- Renders nothing with lit's `nothing` rather than an empty string. `api.render` of a missing entity, `withErrorBoundary`'s default fallback, a `withMotion` or `withErrorBoundary` type with no `render`, and the charts' tooltip and hover targets return `nothing`. Attributes with no value are now left off instead of set empty: `src` and `accept`, a chart path's `d`, a virtual list's `class`, an icon's and an image cropper's `style`, and an OpenUI card's `aria-label`. `alt` stays empty on purpose: to a screen reader, that means a decorative image.

## 6.13.0

### Minor Changes

- New `createAnalytics({ adapter })` (`@inglorious/web/analytics`): the type that measures how an app is used, and only once the user agreed. Its entity's `consent` (`"granted"`, `"denied"` or `null`) is remembered on the device, and while `isAsking` the app renders its own consent prompt, answered with `analyticsConsent`. `analyticsAsk` brings the prompt back. Once granted, every `routeChange` from the router is a page view, and `analyticsTrack` logs the app's own events. Nothing reaches the adapter before consent, and a failing adapter never reaches the app.

## 6.12.0

### Minor Changes

- New `createPushPrompt({ adapter })` (`@inglorious/web/push`): the type that asks a device for push notifications and keeps it registered. It asks in the app's own words first, since a refusal in the system's dialog may be for good: its entity's `isOpen` is a prompt for the app to render, `pushAsk` brings up the system's dialog, and `pushDecline` is remembered on the device. `pushStart` (at sign-in) registers a device already allowed, and `pushStop` (at sign-out) closes the prompt. The adapter supplies `isSupported`, `permission`, `request` and `register`, plus an optional `onTap` whose URLs open with `#router:navigate`.

## 6.11.0

### Minor Changes

- New `withLiveReload` decorator (`@inglorious/web/decorators/with-live-reload`): an entity reloads, by notifying its own `load` event, whenever a table it reads changes. The changes come from a `source` with `subscribe(table, onChange)`, such as `realtimeSource` from `@inglorious/supabase`. `payload` is what the event carries, `isLive` skips changes while the entity is off screen, and a burst of changes becomes one reload after `delay` (300 ms). Every live entity also reloads when the page comes back into view, since a backgrounded phone may have dropped the connection.

## 6.10.2

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/store@12.1.1

## 6.10.1

### Patch Changes

- Announce a navigation to a page with the same name as the previous one, which screen readers skipped because the live region did not change.

## 6.10.0

### Minor Changes

- In an app with the `Router` type, `mount` announces each navigation to screen readers and moves focus back to the top of the new page, as a full page load would. `getPageName` chooses what is announced and `hasAccessibleNavigation: false` turns it off. Links with `data-is-focus-kept` navigate with `state: { isFocusKept: true }`, which keeps focus where it is.

### Patch Changes

- Updated dependencies
  - @inglorious/store@12.1.0

## 6.9.1

### Patch Changes

- The README's quick start registers its `Counter` type under the name its entities use, so the example works as written.

## 6.9.0

### Minor Changes

- `@inglorious/web/pwa` keeps an installed PWA on its latest version. `watchPwaUpdate(registration)` checks for a new version hourly and on every return to the foreground, and applies a downloaded one at launch and on each trip to or from the background, when nobody is mid-task. Given the store, it announces a version that lands mid-session to the `PwaUpdate` type, whose `isUpdateReady` flag and `pwaUpdateApply` event power an "Update now" button.

## 6.8.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0

## 6.8.0

### Minor Changes

- Export `nothing` from `@inglorious/web`. Bind it to leave an attribute off: `id=${id || nothing}` renders no `id` at all, rather than an invalid `id=""`.

## 6.7.2

### Patch Changes

- Documented imports point to paths that exist: `createReactStore`'s JSDoc types come from `@inglorious/store`, and the Web README imports `optimistic` from `@inglorious/store/optimistic` rather than a `withOptimistic` that it does not export.
- Updated dependencies
  - @inglorious/store@11.3.0

## 6.7.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.2.0

## 6.7.0

### Minor Changes

- Types follow the store's: an entity drawn by a library type extends its entity interface, such as `interface AppRouterEntity extends RouterEntity { type: "Router" }`, and the type registers under any name with no cast.

  - `@inglorious/web`'s `Api` is the store's, which loading web's types gives a `render`. `RouterEntity`, `FormEntity` and the sensor entities take `id?: string` and any `type`. `@inglorious/web/test` has types, and the `lit-html` directives (`classMap`, `repeat`, …) are typed rather than `any`.
  - `I18nEntity`, `DataGridProps` and `VirtualListEntity` take `id?: string`; `ButtonProps`' `type` is optional. Component types (`RouterType`, `I18nType`, `LogoType`, …) are type aliases, which fit a store's `types`.
  - `withRealtime` accepts the type the store composes.
  - `@inglorious/react-store`'s `useEntity("form")` gives that entity's own type, and `useSelector` reads the app's state.

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.1.0

## 6.6.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.5
  - @inglorious/utils@5.0.0

## 6.6.1

### Patch Changes

- `api.render` accepts `undefined` in TypeScript, as it already did at runtime, so `api.render(router.route)` type-checks when no route matches.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@11.0.4

## 6.6.0

### Minor Changes

- `mount` marks `<html>` with the `iw-native` class inside a Capacitor app, so CSS can tell the native app from a browser tab.

## 6.5.2

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/store@11.0.3

## 6.5.1

### Patch Changes

- Add "back" router event

## 6.5.0

### Minor Changes

- Enable view transitions

## 6.4.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/store@11.0.2

## 6.4.1

### Patch Changes

- Add HMR Vite plugin
- Updated dependencies
  - @inglorious/store@11.0.1

## 6.4.0

### Minor Changes

- Add PWA and hybrid mobile support

## 6.3.0

### Minor Changes

- Add ElementSize type

## 6.2.0

### Minor Changes

- Add withDebounce decorator to web

## 6.1.2

### Patch Changes

- Fix accessing compass props asynchronously

## 6.1.1

### Patch Changes

- Simplify compass property naming

## 6.1.0

### Minor Changes

- Add compass type to web

## 6.0.0

### Major Changes

- Separate exports

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.0

## 5.0.2

### Patch Changes

- Fix Markdown pages being exported as default

## 5.0.1

### Patch Changes

- Fix Markdown hydration in SSX apps

## 5.0.0

### Major Changes

- Use PascalCase for type names

### Patch Changes

- Updated dependencies
  - @inglorious/store@10.0.0
  - @inglorious/utils@3.8.0

## 4.5.1

### Patch Changes

- Cleanup web package

## 4.5.0

### Minor Changes

- Create a design system and make web package leaner

## 4.4.0

### Minor Changes

- Support web component hydration in SSX

## 4.3.0

### Minor Changes

- Add i18n to SSX

## 4.2.5

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.6.0

## 4.2.4

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.3

## 4.2.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.2

## 4.2.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.1

## 4.2.1

### Patch Changes

- Remove remaining occurrences of allowType

## 4.2.0

### Minor Changes

- Remove allowTypes flag in favor of entity auto-creation

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.0

## 4.1.6

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.4.0

## 4.1.5

### Patch Changes

- Further decrease bundle size by dynamically importing SSR

## 4.1.4

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.3.1
  - @inglorious/utils@3.7.3

## 4.1.3

### Patch Changes

- Document Vue plugin on Web

## 4.1.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.3.0

## 4.1.1

### Patch Changes

- Add `autoCreateEntities` config option to store
- Updated dependencies
  - @inglorious/store@9.2.0

## 4.1.0

### Minor Changes

- Add and document the compute() function for derived state

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.1.0

## 4.0.11

### Patch Changes

- Better document table and list

## 4.0.10

### Patch Changes

- Document component libraries

## 4.0.9

### Patch Changes

- Clarify some points in Web's documentation

## 4.0.8

### Patch Changes

- Document testing in Inglorious Web

## 4.0.7

### Patch Changes

- Use standard render signature for sub-renders

## 4.0.6

### Patch Changes

- Update docs with web components info

## 4.0.5

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/store@9.0.1
  - @inglorious/utils@3.7.2

## 4.0.4

### Patch Changes

- Add Inglorious Web TS example

## 4.0.3

### Patch Changes

- Add JSX support

## 4.0.2

### Patch Changes

- Add SSX templates to create-app

## 4.0.1

### Patch Changes

- Make lazy route loading more robust

## 4.0.0

### Major Changes

- Consolidate route config and type changing

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.0.0

## 3.0.1

### Patch Changes

- Exclude tests from NPM package
- Updated dependencies
  - @inglorious/store@8.0.1
  - @inglorious/utils@3.7.1

## 3.0.0

### Major Changes

- Enable tree-shaking

## 2.6.1

### Patch Changes

- Notify lifecycle events as targeted
- Updated dependencies
  - @inglorious/store@8.0.0

## 2.6.0

### Minor Changes

- Add select type

## 2.5.0

### Minor Changes

- Add route guards

## 2.4.0

### Minor Changes

- Add lazy loaded routes feature

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.4

## 2.3.0

### Minor Changes

- Add a client-server Inglorious Web demo

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.3

## 2.2.3

### Patch Changes

- Improve web framework docs
- Updated dependencies
  - @inglorious/store@7.1.2

## 2.2.2

### Patch Changes

- Fix ESLint not included and remove reactive selectors

## 2.2.1

### Patch Changes

- e93d313: Return function from reactive selector to force re-renders

## 2.2.0

### Minor Changes

- Add reactive selectors

## 2.1.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@7.1.1
  - @inglorious/utils@3.7.0

## 2.1.0

### Minor Changes

- Add default, customizable renderer for web table

## 2.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.0

## 2.0.0

### Major Changes

- Rename @inglorious/lit into @inglorious/web

## 1.3.0

### Minor Changes

- Add list virtualization in @inglorious/web

## 1.2.1

### Patch Changes

- @inglorious/store@7.0.0

## 1.2.0

### Minor Changes

- Add basic router to @inglorious/web

## 1.1.0

### Minor Changes

- Add router type to @inglorious/web

## 1.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.2.1

## 7.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.2.0

## 6.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.3

## 6.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.2

## 6.0.1

### Patch Changes

- Add type safety
- Updated dependencies
  - @inglorious/store@6.1.1

## 6.0.0

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@6.1.0

## 5.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.1

## 5.0.0

### Major Changes

- Move all eager logic to store and devtools

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.0

## 4.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.5.0

## 3.0.2

### Patch Changes

- Lower default fps for apps

## 3.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.4.1

## 3.0.0

### Minor Changes

- Add eager mode by default on store

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.4.0

## 2.0.0

### Minor Changes

- Enable eager mode by default on store

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.3.0

## 1.0.2

### Patch Changes

- Fix notify function defined multiple times in react-store

## 1.0.1

### Patch Changes

- Fix peer dependencies in react store

## 1.0.0

### Major Changes

- Create react-store package

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.2.0
