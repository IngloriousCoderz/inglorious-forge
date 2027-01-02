---
name: web
description: "@inglorious/web: lit-html rendering over @inglorious/store - mount, api, directives, router, forms, device (sensors, geolocation, share, haptics, local notifications, biometrics, keyboard, storage), native app (app links, back button, system bars, store and live updates), PWA updates, sign-in, analytics, place search, push, testing."
---

# @inglorious/web

Conventions: [web-best-practices](../web-best-practices/SKILL.md). Store, events and handlers: [store](../store/SKILL.md).

Subpaths follow the source folders: `@inglorious/web` (`html`, `svg`, `nothing`, `mount`), `rendering/*` (`hydrate`, `static`, `pixel-sprite`), `directives/*`, `device/*`, `app` and `app/*` (native and PWA), `decorators/*`, `test`. Features standing on their own sit at the root: `router`, `form`, `auth`, `analytics`, `push`, `places`, `link-preview`.

The whole tree re-renders; lit-html patches the DOM. All state lives in entities; change it only in handlers via `api.notify`. Prefer `#id:event` with a bare event name. A promise in a handler (a `fetch`, a plugin call) goes through `handleRequest`, or `handleAsync`, from the [store](../store/SKILL.md); wire `api.notify` callbacks by hand only for listeners that fire again and again (DOM events, observers).

```javascript
import { createStore } from "@inglorious/store";
import { html, mount } from "@inglorious/web";

const types = {
  Counter: {
    increment(entity) {
      entity.value++;
    },
    render(entity, api) {
      return html`<button @click=${() => api.notify(`#${entity.id}:increment`)}>${entity.value}</button>`;
    },
  },
};

const store = createStore({ types, entities: { counter1: { type: "Counter", value: 0 } } });
mount(store, (api) => html`${api.render("counter1")}`, document.getElementById("root"));
```

- `mount(store, renderFn, element, { onError, fallback, hydrate, hasAccessibleNavigation, getPageName })` hydrates existing markup, notifies `init` once mounted and resolves to an unsubscribe.
- `autoCreateEntities: true` creates one entity per type (init in `create`); list several instances in `entities`.
- `api`: `render(id)`, `getEntity(id)`, `getEntities()`, `select(fn)`, `notify(event, payload)`, `dispatch`, `getTypes`, `getType`.
- `withDebounce(delay, ["saveData"])` from `@inglorious/web/decorators/with-debounce`: the handler runs after the delay in an update of its own (`saveDataDebounced` event), so it may write to the entity. Same for `withThrottle` (`<handler>Throttled`). Debounce a request by wrapping the event that starts it: `[Type, withDebounce(300, ["search"])]` with `handleRequest("search", ...)`.

```javascript
import { html, nothing, svg } from "@inglorious/web"; // id=${id || nothing} omits the attribute
import { choose } from "@inglorious/web/directives/choose";
import { classMap } from "@inglorious/web/directives/class-map";
import { ref } from "@inglorious/web/directives/ref";
import { repeat } from "@inglorious/web/directives/repeat";
import { styleMap } from "@inglorious/web/directives/style-map";
import { unsafeHTML } from "@inglorious/web/directives/unsafe-html";
import { when } from "@inglorious/web/directives/when";
import { spread } from "@inglorious/web/directives/spread"; // html`<a ${spread(rest)}>`
```

A component with props it doesn't know in advance spreads them with `` html`<a class="link" ${spread(rest)}>` ``: lowercase string, number and boolean props become attributes, server-rendered too (`true` empty, `false` left off); every prop is also applied in the browser, properties and style objects included; a function only as a property, never an attribute (CSP). It works in `html`, `svg` and `staticHtml` from `@inglorious/web`, not with lit-html's own tags.

## Router

```javascript
import { Router, setRoutes, pageRouteChange, safePath } from "@inglorious/web/router";

const entities = { router: { type: "Router" } };
setRoutes({ "/": "homePage", "/users/:id": "userPage", "/clients": () => import("./pages/clients.js"), "*": "notFoundPage" });

const renderApp = (api) => {
  const { route } = api.getEntity("router");
  return html`<main>${route ? api.render(route) : ""}</main>`;
};

api.notify("#router:navigate", "/users/456"); // or { to, replace: true }
```

- Lazy routes register every named export with an entity and route to the default (or first rendering) export; `isLoading`, `loadingPath`. Lazy pages missed earlier broadcasts: read what they need in `create`.
- `mount` announces navigation and moves focus; `data-is-focus-kept` or `state: { isFocusKept: true }` keeps it; `getPageName`, `hasAccessibleNavigation: false` options.
- In `routeChange` read the route from the payload; the router entity still names the old one.
- Page loads: `routeChange: pageRouteChange({ select: (p) => p.params.jobId, open: (entity, id, api) => ..., close: (entity) => ... })`.
- Guards: a decorator whose `routeChange` checks `payload.route !== entity.id`, reads the session with `api.getEntity("session")` (events in a chain see each other's changes), redirects with `replace: true`, else calls `type.routeChange?.(...)`. Redirect back with `safePath(router.query.from) ?? "/"`; carry `from` through onboarding (`/onboarding?from=...`) too, or a sign-up from a shared link loses it.

## Form

```javascript
import { Form, getFieldValue, getFieldError, isFieldTouched } from "@inglorious/web/form";
const entities = { loginForm: { type: "Form", initialValues: { username: "", password: "" } } };
```

Events: `fieldChange` `{ path, value, validate? }`, `fieldBlur` `{ path, validate? }`, `fieldArrayAppend|Remove|Insert|Move`, `reset`, `validate`/`validateAsync` `{ validate }`, your own `submit`.

## Clock

`Clock` (`@inglorious/web/clock`): `{ type: "Clock", intervalMs: 15_000 }` keeps `now`, and broadcasts `clockTick` with the time (default every second). Render from `api.getEntity("clock").now`, not `Date.now()`; handle `clockTick(entity, now, api)` in any type to react. One per app, at the longest interval that is precise enough.

## Device

`@inglorious/web/device/*`: what the phone or browser can sense or do. Each is an entity type: a plain object when it needs nothing (`Keyboard`, `Compass`), a `createX({ plugin, ... })` factory when it needs a Capacitor plugin or an adapter. It starts in `create`, stops in `destroy`, scopes its events (`#id:event`) and keeps handles (listeners, observers, timers) in the factory's closure, never in the entity, so the entity stays serializable.

### Sensors

Entity types; most watch on `create`, with `isSupported`, `isWatching` and `<name>Watch`/`<name>Unwatch` events.

- `Compass` (`device/compass`): `heading`, `isActive`, `isPermissionGranted`, `isLoading`, `error`, `manualOffset`; events `compassPermissionsRequest` (iOS asks), `compassWatch`, `compassUnwatch`.
- `createGeolocation({ plugin })` (`device/geolocation`; `Geolocation` from `@capacitor/geolocation`): `position` `{ coords, timestamp }`, `isLoading`, `error`; events `geolocationRequest(options)`, `geolocationWatch(options)`, `geolocationUnwatch`. Readings a plugin leaves out are stored as `null`.
- `ElementSize` (`device/element-size`): `width`, `height` of the element matching `selector`.
- `MediaQuery` (`device/media-query`): `matches` for the entity's `media`.
- `NetworkStatus` (`device/network-status`): `isOnline`.
- `PageVisibility` (`device/page-visibility`): `isVisible`.

### Share

```javascript
import { Share } from "@capacitor/share";
import { createShare } from "@inglorious/web/device/share";

const types = { Share: createShare({ plugin: Share }) };
api.notify("#share:share", { title, text, url }); // fileName too: a file
```

Native app with the plugin: system sheet. Browser: a `url` with `fileName` downloads; else Web Share; else the link is copied (silently: toast it from `onResult(result, api)`; `onError(error, api)` too, both for the latest share only). Entity: `result` `shared|downloaded|copied|cancelled` (closing the sheet isn't an error), `status`/`error` (`unsupported|failed`) from `handleRequest`, `canShare` (a link can be shared at all).

### Audio player

```javascript
import { AudioPlayer } from "@inglorious/web/device/audio-player";
// entity: { type: "AudioPlayer", src, title?, artist?, album?, artwork?, volume?, loop? }
api.notify("#player:audioPlayerPlay"); // also Pause, Seek(seconds), Load(src), VolumeChange(0..1), LoopChange(bool)
```

One `<audio>` element per entity, kept outside it. State follows the element's events: `isPlaying`, `isLoading` (buffering), `currentTime`, `duration` (`null` until known), `error` (`aborted|network|decode|unsupported`), `isBlocked` (played before the user's first tap: show a play button). A file the app has plays as `URL.createObjectURL(blob)`; `downloadAudio(url, init?)` (same import) fetches one whole → `blob:` URL, rejects on a non-OK status: the `run` of a `handleRequest` (`status`/`error` fields renamed, the player has `error`), for files behind a header `<audio>` can't send. The keeper revokes the URL. Track end notifies `#id:audioPlayerEnded`: add the handler to the type. With a `title`, the lock screen shows the track and its progress, and its play/pause/seek send the same events (Media Session; the last player to play owns it).

### Haptics

```javascript
import { Haptics } from "@capacitor/haptics";
import { haptics } from "@inglorious/web/device/haptics";

haptics.use(Haptics); // native app: system haptics
haptics.selection(); // toggle flipped, threshold crossed
haptics.impact("heavy"); // light | medium (default) | heavy
haptics.notification("error"); // success (default) | warning | error
```

Each call returns whether it played. Without the plugin: `navigator.vibrate` (Chrome on Android, after the user's first tap); iOS browsers stay silent. Plugin failures are swallowed. `PullToRefresh` ticks via `haptics.selection()` when it arms.

### Local notifications

```javascript
import { LocalNotifications } from "@capacitor/local-notifications";
import { createLocalNotifications } from "@inglorious/web/device/local-notifications";
const types = { Reminders: createLocalNotifications({ plugin: LocalNotifications }) };
api.notify("#reminders:localNotificationSchedule", { id: 1, title, body, at: new Date(...), url: "/jobs/1" });
api.notify("#reminders:localNotificationCancel", 1);
```

Native: shown even with the app closed; browser: Notification API while the page is open. `id` is a whole number the app picks. Entity `permission` (`granted|denied|prompt|unsupported`, `null` until known); `localNotificationsAsk` from a tap. Taps on one with `url` go through `onTap(url, api)`, default `#router:navigate`.

### Biometrics

```javascript
import { NativeBiometric } from "@capgo/capacitor-native-biometric";
import { createBiometrics } from "@inglorious/web/device/biometrics";
const types = { Biometrics: createBiometrics({ plugin: NativeBiometric }) };
api.notify("#biometrics:verify", { reason: "Unlock your account" });
```

Entity `isAvailable`, `biometryType` (`face|fingerprint|iris|multiple|passcode`), `result` (`verified|cancelled`), `status`/`error` (`unavailable|failed`) from `handleRequest`. Never available in a browser. iOS needs `NSFaceIDUsageDescription`.

### Keyboard

```javascript
import { Keyboard } from "@inglorious/web/device/keyboard";
const types = { Keyboard };
const entities = { keyboard: { type: "Keyboard" } };
```

Entity `isSupported`, `isOpen`, `height` (what the keyboard covers; 0 where the page shrinks for it, as in an Android app), from `visualViewport`, no plugin. The type also sets `--iw-keyboard-height` on `<html>` and `.iw-keyboard-open` while up: Inglorious UI sheets, snackbars and toasts move above it, bottom navigation hides. Own fixed elements: `bottom: var(--iw-keyboard-height, 0px)`. Opens only with a text field focused, closes only when the viewport grows back (not on blur, so a tapped button doesn't move before its click).

### Storage

```javascript
import { Preferences } from "@capacitor/preferences";
import { createNativeStorage } from "@inglorious/web/device/storage";
const preferences = createNativeStorage({ plugin: Preferences }); // localStorage in a browser
const types = { Settings: [Settings, withStorage(["theme"], { storage: () => preferences })] };
```

The OS can clear a WebView's localStorage; Preferences survives. Native reads are async: defaults first, then `storageRestore`. Also fits Supabase's `auth.storage`.

`createSecureStorage({ plugin: NativeBiometric })` (same module): the Keychain or Keystore for secrets such as Supabase's session; localStorage in a browser. A saved secret that fails to read rejects rather than reading `null`, so a flaky read never signs the user out. Each key is read from the plugin once, then served from memory (StrongBox decrypts are slow).

## Native app

`@inglorious/web/app/*`: the app as installed, native (below) or a PWA (`app/pwa`, see PWA updates). The native ones do nothing outside a native app; `isNative()` from `@inglorious/web/app` says whether it is one.

### App links

```javascript
import { App } from "@capacitor/app";
import { createAppLinks } from "@inglorious/web/app/app-links";

const types = { AppLinks: createAppLinks({ plugin: App }) }; // launch URL and appUrlOpen → #router:navigate; no-op outside native
const entities = { appLinks: { type: "AppLinks" } };
```

`router` names another router entity; entity `url` is the last link opened. The domain must vouch for the app with `/.well-known/apple-app-site-association` (iOS) and `/.well-known/assetlinks.json` (Android): `native.appLinks` in `package.json` generates both, plus the Associated Domains entitlement and the intent filter ([create-app](../create-app/SKILL.md)). Exclude links carrying auth tokens so sign-in stays in the browser.

Links to share: `appUrl(path, import.meta.env.VITE_APP_URL)` from `@inglorious/web/app`, the page's origin in a browser, the App Links domain in a native app (whose own origin is local). create-app's Vite config sets `VITE_APP_URL` from `native.appLinks.domain`.

### Back button

```javascript
import { createBackButton } from "@inglorious/web/app/back-button";

const types = { BackButton: createBackButton({ plugin: App }) }; // Android back: history.back(), or exitApp() on a root path or empty history
const entities = { backButton: { type: "BackButton", rootPaths: ["/", "/profile"] } };
```

Navigate between root paths (tabs, drawer) with `{ to, replace: true }` so they don't pile up history. No-op outside native; iOS has no back button.

### System bars

```javascript
import { SystemBars } from "@capacitor/core";
import { createSystemBars } from "@inglorious/web/app/system-bars";

const types = { SystemBars: createSystemBars({ plugin: SystemBars }) }; // bar style from the app's color-scheme, follows theme class changes
const entities = { systemBars: { type: "SystemBars" } };
```

Without it, Android's bars follow the device's dark mode: white icons on a light app. `color-scheme: light dark` keeps the device's style. Entity `style` (`DARK|LIGHT|DEFAULT`); no-op outside native.

### Store updates

```javascript
import { App } from "@capacitor/app";
import { createNativeUpdate } from "@inglorious/web/app/update";

const types = { NativeUpdate: [createNativeUpdate({ adapter, plugin: App }), template] }; // checks at launch and every resume; no-op outside native
```

Adapter: `requirement(platform)` → `{ minBuild, storeUrl }` or `null` (`supabaseNativeUpdate` from [supabase](../supabase/SKILL.md)). Entity `isUpdateRequired`, `storeUrl`; events `nativeUpdateCheck` `{ platform, build }` (sent by the type with `plugin`, or by the app), `nativeUpdateApply` (opens the store). Failed checks keep the last answer. Render only the update page while `isUpdateRequired`.

### Live updates

```javascript
import { LiveUpdate } from "@capawesome/capacitor-live-update";
import { createLiveUpdate } from "@inglorious/web/app/live-update";

const types = {
  LiveUpdate: createLiveUpdate({ plugin: LiveUpdate, app: App, manifestUrl, release: Number(import.meta.env.VITE_LIVE_UPDATE_RELEASE) }),
};
```

Replaces a Capacitor app's web code without the stores. Manifest `{ release, minBuild, url, checksum, signature }` (published by `publishLiveUpdate`, [supabase](../supabase/SKILL.md)); wanted when `release` is newer than the running one and the build ≥ `minBuild`. Checks at launch, hourly (`checkEveryMs`) and on resume, downloads in the background, applies on pause; entity `isUpdateReady`, `pendingRelease`, events `liveUpdateReady(release)`, `liveUpdateApply`. Stamp only release builds with `release` (a timestamp): without one, or outside native, the type does nothing. Plugin config: `publicKey` (one line), `readyTimeout`, `autoBlockRolledBackBundles`. Raise `minBuild` when anything native changes.

## PWA updates

```javascript
import { isNative } from "@inglorious/web/app";
import { createPwaUpdate } from "@inglorious/web/app/pwa";
import { registerSW } from "virtual:pwa-register";

if (!isNative()) registerSW();
const types = { PwaUpdate: createPwaUpdate() }; // reads navigator.serviceWorker.ready; no-op native or without a worker
const entities = { pwaUpdate: { type: "PwaUpdate" } };
```

Needs `registerType: "prompt"`, `injectRegister: false`. Checks hourly (`checkEveryMs`) and on foreground; applies at launch and background transitions. Entity `isUpdateReady`; events `pwaUpdateReady`, `pwaUpdateApply`. `applyPwaUpdate()` reloads onto the waiting worker.

## Sign-in

```javascript
import { createAuth } from "@inglorious/web/auth";

const types = { Auth: { ...createAuth({ adapter, methods: ["password", "code"] }), render } }; // `user` follows the session from `create`; `isReady` once it's read
```

`isCodeFirst` (with `"password"` and `"code"`): the email leads to a code, and `signInShow` to the password. `createSecondFactor({ adapter: supabaseSecondFactor(supabase, { issuer }) })`, also from `@inglorious/web/auth`: `load` sets `factor` `{ id, qrCode?, secret?, uri? }` (the last three until the first code), `codeSubmit(code)`, then `#id:verified`; `reset` on sign-out. The backend must refuse without it (`auth.jwt() ->> 'aal'` is `aal2`).

`methods`: `password` (sign in, sign up confirmed by code, reset by code), `code` (code only, creates the account), `google`, `apple` (ID token, creates the account), `passkey` (added once signed in), any other name (`microsoft`, `facebook`, `linkedin`, `github`, `discord`…: redirect, creates the account). Entity `methods` keeps what the device can use (no `apple` in an Android app, nor in the plugin's `initialize` there; `passkey` needs WebAuthn or `passkey.plugin` natively; redirects need `adapter.startRedirect`, and natively `socialLogin.callbackScheme`; natively the `SocialLogin` and `CapacitorPasskey` plugins count only if `Capacitor.isPluginAvailable` (a binary built before them, live-updated, hides their methods); Google/Apple need a client ID (`webClientId`, `iOSClientId` or `clientId`) in their options; with `adapter.enabledProviders()` providers stay hidden until it answers, then only those on, and with `adapter.passkeysEnabled()` passkeys likewise (`providersFound(enabled)`, with `passkey` when on); in an iOS app offering `apple`, other providers hide while Apple is unavailable, rule 4.8). Entity `step` `email|password|signUp|code|reset`, `email`, `codeFor`, `status` `idle|loading`, `error` key (`invalidEmail`, `invalidCode`, `weakPassword`, `invalidCredentials`, `accountExists`, `passkeyExists`, `identityExists`, `lastIdentity`, `secondFactorRequired` (also notified as `#id:secondFactorRequired`: handle it with `#secondFactor:load`, show that screen while the error lasts; the renewed session clears it, then retry), `rateLimited`, `captcha`, `network`, `unknown`), `isCodeResent`, `isPasswordVisible` (reset with the step), `isEraseAsked`, `isPasskeyAdded`, `user`, `identities` (`[{ id, provider, email }]`, loaded after each sign-in, emptied on sign-out), `passkeys` (`[{ id, name, createdAt, lastUsedAt }]`, loaded with them and after `passkeyAdd`/`passkeyRemove`), `isReady`. Events: `emailSubmit(email)`, `signInSubmit(password)`, `signUpSubmit({ password, data })`, `codeSubmit(code)`, `resetSubmit({ code, password })`, `signUpShow`, `signInShow`, `codeRequest`, `codeResend`, `resetRequest`, `back`, `passwordVisibilityChange(isVisible)` (for a `PasswordInput`), `signOut`, `accountEraseAsk`, `accountErase`, `accountEraseCancel`, `providerSignIn(provider)`, `passkeySignIn`, `passkeyAdd`, `passkeyRemove(id)`, `identityLink(provider)` (ID token or redirect with `{ link: true }`; a web redirect comes back through `linkFinish`, no `signedIn`), `identityUnlink(id)`. Config `socialLogin: { plugin: SocialLogin, google, apple, callbackScheme }` (`@capgo/capacitor-social-login`, native and browser popup; per-provider `initialize` options; nonce hashed for the provider, raw to the adapter; `name` from the plugin's `profile` (Apple: first sign-in only, not in its token); a closed prompt is no error; redirects: in a browser `location.assign` to `startRedirect(provider, location.href)` and a sessionStorage mark, so the next `create` notifies `redirectFinish` → `finishRedirect()`; natively `openAuthSession` to `<callbackScheme>://auth` (register it in `native.urlSchemes`) → `finishRedirect(callbackURL)`; `AppLinks` routes only http(s) URLs), `passkey: { plugin: CapacitorPasskey }` (`@capgo/capacitor-passkey`, native only: shims WebAuthn). Render nothing until `isReady`, the screen while `!user`. Every sign-in notifies `#id:signedIn` `{ user, isNew }`: add a `signedIn` handler to the type (onboarding when `isNew`). `linkSubmit({ tokenHash, purpose })` for a page an email link opens (behind a tap: mail scanners). Adapter: `supabaseAuth` from [supabase](../supabase/SKILL.md), or any object with `onSessionChange`, `signIn`, `signUp` (→ user or `null` when a code must confirm), `sendCode`, `verifyCode(email, code, purpose)`, `verifyLink(tokenHash, purpose)`, `resendCode`, `sendResetCode`, `updatePassword`, `signOut`, `eraseAccount`, `errorCode` (`cancelled` for a closed passkey prompt), optional `accountExists`, `prepare(action)` (early CAPTCHA), `signInWithIdToken(provider, { token, nonce, accessToken, name, code, redirectUri })` → `{ user, isNew }` (Apple: `code` its authorization code, `redirectUri` the page in a browser, for revoking tokens on erasure), `startRedirect(provider, redirectTo, { link })` → URL, `finishRedirect(callbackUrl?)` → `{ user, isNew }` or `null` (refused), `signInWithPasskey()` → user, `addPasskey()`, `listPasskeys()` → `[{ id, name, createdAt, lastUsedAt }]`, `removePasskey(id)`, `listIdentities()`, `linkIdToken(provider, { token, nonce, accessToken, code, redirectUri })`, `unlinkIdentity(id)`, `enabledProviders()` → provider names, `passkeysEnabled()` → boolean.

## Analytics

```javascript
import { createAnalytics } from "@inglorious/web/analytics";
const types = { Analytics: [createAnalytics({ adapter }), template, withStorage(["consent"], { key: "my-app-analytics" })] };
api.notify("#analytics:analyticsTrack", { name: "sign_up", params: { method: "email" } });
```

Adapter: `setConsent(isGranted)`, `pageView({ route, path })`, `event(name, params)`, optional `isSupported()` (`false`: never asks, never calls). Nothing before consent; `routeChange` is a page view. Entity `consent` (`granted|denied|null`; kept between visits only by `withStorage`), `isAsking`. Events `analyticsConsent` (boolean), `analyticsAsk`, `analyticsTrack`. The prompt can be `ConsentBanner` from `@inglorious/ui`.

## Place search

```javascript
import { Combobox } from "@inglorious/ui/combobox";
import { createPlaceSearch, photonPlaces } from "@inglorious/web/places";
const types = { PlaceSearch: [Combobox, createPlaceSearch({ adapter: photonPlaces() })] };
const entities = { venue: { type: "PlaceSearch", noOptionsMessage: "Type a place", changeEvent: "#jobForm:placeChange" } }; // payload { value, options: [place] }
```

Makes the Combobox `isRemote`; searches after `delay` (300 ms) of pause, none under `minLength` (3), only the latest answer counts. Config/entity `near` `{ lat, lng }` and `language`. Place: `value`, `label`, `kind`, `name`, `street`, `houseNumber`, `postcode`, `city`, `region`, `country`, `countryCode`, `lat`, `lng`. Entity `placesStatus`, `placesError` (the Combobox's `error` stays validation). Adapter: `search({ text, near, language })` → places; `photonPlaces({ url, limit, languages, fetch })` is OpenStreetMap, free, no key, fair use.

## Link previews

```javascript
// middleware.js (Vercel Routing Middleware), matcher on the shareable paths
import { isPreviewAgent, previewPage } from "@inglorious/web/link-preview";
if (!isPreviewAgent(request.headers.get("user-agent"))) return; // browsers get the app
return new Response(previewPage({ title, description, url, image, siteName, locale }), { headers: { "Content-Type": "text/html; charset=utf-8" } });
```

Chats and social networks read a link's meta tags without running scripts, so a browser-rendered app previews every link alike. Answer only the preview fetchers: `previewPage` writes OG/Twitter tags, `noindex`, escaped, description cut to 200. Read the data with the public key, so a preview shows no more than the page; return nothing to let the request through. Pages for search engines: SSX instead.

## Pixel sprites

```javascript
import { pixelSprite } from "@inglorious/web/rendering/pixel-sprite";
const BIT = ["..AA..", ".APPA.", "..AA.."];
html`<h1>${pixelSprite(BIT, { A: "var(--accent)", P: "#ece8df" }, { class: "logo", label: "Bit" })} Depth</h1>`;
```

Pixel art as text (one string per row, one character per pixel; `.`, spaces and keys mapped to `null` transparent; unknown keys throw) → inline `<svg>`, one `<rect>` per run, `viewBox` one unit per pixel, `crispEdges`. Size with CSS. Colours can be CSS variables. Decorative (`aria-hidden`) unless given `label`. For canvas games: `@inglorious/renderer-2d/image/pixels.js`.

## Push

```javascript
import { createPushPrompt } from "@inglorious/web/push";
const prompt = createPushPrompt({ adapter, onTap });
const types = { PushPrompt: [{ ...prompt, ...template, sessionStart: prompt.pushStart, sessionEnd: prompt.pushStop }, withStorage(["isDeclined"])] };
```

Adapter: `isSupported()`, `permission()`/`request()` → `granted|denied|prompt` (browser `request` calls `Notification.requestPermission()` before any await), `register()`, optional `onTap(listener)`. App unregisters at sign-out. Entity `isOpen`, `isActive`, `isDeclined` (keep with `withStorage`), `permission` (`granted|denied|prompt|unsupported`, `null` until known, for a preferences page); events `pushStart`, `pushStop`, `pushAsk` (from the tap), `pushDecline`, `pushCheck` (reads `permission` again). Taps navigate unless `onTap(url, api)`.

## Testing

```javascript
import { trigger, render } from "@inglorious/web/test";

const { entity, events } = trigger({ type: "Counter", id: "c", value: 10 }, Counter.increment, { amount: 5 });

const root = document.createElement("div");
render(Counter.render({ id: "c", value: 42 }, api), root);
```

DevTools: `createDevtools().middleware` from `@inglorious/store/client/devtools.js` in dev.
