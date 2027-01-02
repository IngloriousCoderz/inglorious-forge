# @inglorious/create-game

## 1.53.0

### Minor Changes

- An app with push, sign-in, routing and Inglorious UI lets people choose which pushes reach them, on the preferences page. A new kind is a line in `src/common/notification-kinds` and its label, without a migration.

## 1.52.2

### Patch Changes

- Size the app shell with `100svh` instead of `100dvh`: after a refresh of the installed app, Chrome on Android may give `dvh` the height of an address bar that isn't there, and the whole screen scrolls.

## 1.52.1

### Patch Changes

- With `--ui`, the generated pages are made of Inglorious UI's components: `Flex` for the layout, `Typography` for titles and texts, `Link` for links and `Container` for the width of the account pages, rather than bare tags and classes in `src/app/style.css`. Without `--ui`, the markup and the CSS stay.

## 1.52.0

### Minor Changes

- New apps cover more of the moments in between:

  - With `--routing`, an address no page has gets a page that says so, in `src/views/not-found`.
  - With `--pwa` or `--mobile`, a bar says when there is no connection, in `src/common/offline-bar`.
  - With `--auth`, `--pwa` or `--mobile`, the logo shows while the app starts, instead of a blank screen.
  - With `--auth`, the steps that ask for a password give password managers the email, and in an app with several languages the sign-in screen has a language picker.
  - Saving the profile and deleting the account say so on their button while they are under way.

## 1.51.1

### Patch Changes

- The app shell no longer grows taller than the screen when a page holds absolutely positioned content, such as text for screen readers alone, and the sign-in button says "Please wait…" while a request is under way.

## 1.51.0

### Minor Changes

- New projects no longer come with an MIT `LICENSE` in the name of Inglorious Coderz: they have no license file, and `"license": "UNLICENSED"` in `package.json`, until you choose one.

  A project created before has that file too: replace it, and the `license` field, if its code isn't meant to be MIT.

## 1.50.0

### Minor Changes

- Apps with PWA support or live updates offer a version that lands while the app is in use, with an "Update now" bar in `src/common/update-bar`.

## 1.49.1

### Patch Changes

- Add `onRemove` to `Avatar`: an × in the corner of a picture removes it. The profile page of `create-app` uses it in place of a button.

## 1.49.0

### Minor Changes

- In a mobile app with page transitions, switching tabs on a phone slides towards the tab that was tapped, while the app bar, the tab bar and the drawer hold still.

## 1.48.1

### Patch Changes

- The sign-in screen no longer shows the password just typed in the field of the code: each step has fields of its own

## 1.48.0

### Minor Changes

- With sign-in and routing, a new app gets a profile page with a name, a photo (with Inglorious UI) and the way to edit them, a page of preferences (language, usage statistics, push notifications) and one of ways to sign in, on a `profiles` table and an `avatars` bucket. Apps already created are not affected.

## 1.47.0

### Minor Changes

- Apps with a sign-in provider get a `supabase/.env.example` with the keys that `supabase/config.toml` reads, and apps with push or Apple sign-in a `supabase/functions/.env.example` with their Edge Functions' secrets. The secrets are commented out, since setting them on the hosted project would send the empty ones too.

## 1.46.0

### Minor Changes

- Give the mobile layout a full app shell on wider screens: a drawer with the app's name, which a menu button opens over the page or hides from beside it and which shrinks to its icons, and an app bar with the page's title
- Put the language picker on the Profile page, rather than in the app bar, in apps with sign-in and routing

### Patch Changes

- Accept passkeys and sign-in redirects locally when Vite moves to another port because 5173 is taken

## 1.45.0

### Minor Changes

- With `--ui`, each sign-in step is Inglorious UI's `SignInForm` and the provider and passkey buttons are its `SignInOptions`, under an "or" divider when there is an email form. Password fields are its `PasswordInput`, shown as text through `createAuth`'s `isPasswordVisible`.

  With `--ui`, the push prompt is Inglorious UI's `PromptBar` and the page of a native build too old to run its `UpdateRequired`, in place of the generated `Prompt` and markup.

## 1.44.0

### Minor Changes

- With `--ui`, the ways to sign in beside Sign out are Inglorious UI's `ConnectedAccounts` and the passkeys its `PasskeyList`, with a heading on the profile page and a message when the account has no passkey yet.

## 1.43.0

### Minor Changes

- `inglorious-supabase email-templates` sends the email templates and subjects in `supabase/config.toml` to the linked project, and none of the file's other settings: it runs `supabase config push` on a config that declares only them, so the CLI shows the changes and asks first. Apps made with `create-app --auth` run it as `pnpm emails:push`, instead of pasting the templates in the dashboard.

## 1.42.2

### Patch Changes

- `pnpm release:version` raises the app's version. The app's `package.json` is private, and Changesets 3 skips private packages unless `.changeset/config.json` has `"privatePackages": { "version": true, "tag": false }`, which new apps now get. Apps made before need that line added to their `.changeset/config.json`.

## 1.42.1

### Patch Changes

- `inglorious-capacitor passkey-origins` prints the origins a WebAuthn server such as Supabase Auth must accept for the app's passkeys: the site's, and an `android:apk-key-hash:` one for each fingerprint in `native.android.sha256`. Apps made with `create-app --auth` point to it in their README.

## 1.42.0

### Minor Changes

- Keep the Edge Functions on the installed `@inglorious/supabase`.

  - `@inglorious/supabase`: `inglorious-supabase edge-imports` points every import of `@inglorious/supabase/edge` under `supabase/functions/` at the installed version. Deno reads the imports, not `package.json`, and a caret range on a 0.x version never reaches the next minor.
  - `@inglorious/create-app`: `pnpm edge:check` runs it before checking the functions. In an app made earlier, put `inglorious-supabase edge-imports && ` at the start of the `edge:check` script.

## 1.41.0

### Minor Changes

- Revoke Apple's tokens when Apple is disconnected from an account.

  - `@inglorious/supabase`: `unlinkIdentity` of an Apple identity calls `appleTokenFunction` with `{ revoke: true }`, and `revokeAppleTokens` now also deletes the tokens it revokes. An `appleTokenFunction` written for the previous version answers `{ revoke: true }` with an error, which leaves the unlink standing: have it call `revokeAppleTokens(db, user.id, key)` for that body.
  - `@inglorious/create-app`: the generated `apple-token` function revokes the caller's tokens for `{ revoke: true }`.

- List and remove the account's passkeys.

  - `@inglorious/web`: the `createAuth` entity's `passkeys` lists the account's passkeys, as `{ id, name, createdAt, lastUsedAt }`, read with the ways in through the adapter's optional `listPasskeys` and again after `passkeyAdd`. `passkeyRemove(id)` removes one through the adapter's `removePasskey`. The success payload of `identitiesLoad` is now `{ identities, passkeys }`.
  - `@inglorious/supabase`: `supabaseAuth` adds `listPasskeys` and `removePasskey`, over `auth.passkey.list` and `auth.passkey.delete`.
  - `@inglorious/create-app`: with `passkey`, the account's passkeys are listed beside Sign out, each with a Remove button, above Add a passkey. A TypeScript app's tab bar navigates from each tab's own click, which type-checks.

## 1.40.0

### Minor Changes

- Revoke Sign in with Apple tokens when an account is erased, as Apple asks.

  - `@inglorious/web`: `createAuth` hands Apple's authorization `code`, and in a browser the `redirectUri` it was issued for, to the adapter's `signInWithIdToken` and `linkIdToken`.
  - `@inglorious/supabase`: `supabaseAuth` takes `appleTokenFunction`, an Edge Function it calls with `{ code, idToken, redirectUri }` after each Apple sign-in or link. `@inglorious/supabase/edge` adds `appleKeyFromEnv`, `appleClientSecret`, `saveAppleToken` and `revokeAppleTokens`, and `eraseUser` takes `apple`, a Sign in with Apple key, to revoke the user's kept tokens before deleting them.
  - `@inglorious/create-app`: with `--auth-methods` including `apple`, the app gets an `apple-token` Edge Function, an `apple_tokens` migration, `appleTokenFunction: "apple-token"` in `src/api/auth`, and an `erase-account` that revokes Apple's tokens once `APPLE_TEAM_ID`, `APPLE_KEY_ID` and `APPLE_PRIVATE_KEY` are set.

## 1.39.0

### Minor Changes

- - `@inglorious/ui`: `Button` (and `IconButton`, `Fab`, `ButtonGroup`) takes `color: "contrast"`, black on a light theme and white on a dark one in every theme, as Sign in with Apple asks. `Switch` takes `labelPlacement: "start"` and `isFullWidth`, for a settings row with the label first and the switch at the end, and its `label` and `description` take markup, such as an icon beside the words.
  - `@inglorious/create-app`: with `--ui`, the sign-in buttons show the providers' logos in their colors, from `@iconify-icons/logos`, Apple's button is black or white with `color: "contrast"`, and the ways to sign in are switches, on for each provider the account signs in with.
- Providers show once they are turned on.

  - `@inglorious/web`: with the adapter's optional `enabledProviders()`, `createAuth` shows a provider's button only once the backend says it is on, so turning it off there hides it with no new deploy. Google and Apple also need a client ID in their `socialLogin` options. In an iOS app that offers Apple, the other providers show only along with it, as the App Store asks.
  - `@inglorious/supabase`: `supabaseAuth` reads the providers turned on from Supabase Auth's public settings.
  - `@inglorious/create-app`: asked how people sign in, it preselects every provider, and `supabase/config.toml` lists them turned off until their keys are in `supabase/.env`. The generated README explains how to turn each one on.

## 1.38.1

### Patch Changes

- - `@inglorious/web`: when `createAuth` fails to start the social login plugin, for example because the page's content security policy blocks a provider's script or the device is offline, the next Google or Apple sign-in starts it again instead of failing until the page reloads.
  - `@inglorious/create-app`: the generated README no longer asks for Google's client secret, which an ID token doesn't need.

## 1.38.0

### Minor Changes

- Connect more ways to sign in to an account.

  - `@inglorious/web`: `createAuth`'s entity lists the account's providers in `identities` once signed in. `identityLink(provider)` connects another one, with an ID token for Google and Apple or a redirect for the others, and `identityUnlink(id)` disconnects one. The adapter's `startRedirect` takes `{ link }` as a third argument, and linking needs `listIdentities`, `linkIdToken` and `unlinkIdentity`. New error keys: `identityExists` and `lastIdentity`.
  - `@inglorious/supabase`: `supabaseAuth` implements them with Supabase's manual linking, which has to be turned on (**Allow manual linking**, `[auth] enable_manual_linking = true` locally).
  - `@inglorious/create-app`: with any provider, the account actions show a section to connect and disconnect the providers, and `supabase/config.toml` turns on manual linking.

## 1.37.0

### Minor Changes

- Sign in with Google, Apple, Microsoft, Facebook, LinkedIn, GitHub, Discord and passkeys.

  - `@inglorious/web`: `createAuth` takes the methods `"google"`, `"apple"` and `"passkey"`, and any other provider name, such as `"microsoft"`, `"facebook"` or `"linkedin"`, which signs in with a redirect through the adapter's `startRedirect` and `finishRedirect`. It takes `socialLogin: { plugin, google, apple, callbackScheme }` (`@capgo/capacitor-social-login`) and, in a native app, `passkey: { plugin }` (`@capgo/capacitor-passkey`). New events `providerSignIn`, `redirectFinish`, `passkeySignIn` and `passkeyAdd`, the entity's `isPasskeyAdded` and the error `"passkeyExists"`. The entity's `methods` now lists only what the device can use: no Apple in an Android app, no passkeys without WebAuthn. `AppLinks` routes only `http` and `https` URLs, leaving the app's own scheme to the plugins.
  - `@inglorious/supabase`: `supabaseAuth` adds `signInWithIdToken`, `startRedirect`, `finishRedirect`, `signInWithPasskey` and `addPasskey`, and names passkey errors. Apple's name, which only the app receives, goes into the account's `full_name` metadata.
  - `@inglorious/capacitor`: `native.ios.entitlements` adds entitlements, such as Sign in with Apple's, and `native.urlSchemes` registers URL schemes on iOS and Android. With `plugins.CapacitorPasskey.origin` in the Capacitor config, `configure` writes `webcredentials` into `apple-app-site-association` and `get_login_creds` into `assetlinks.json`.
  - `@inglorious/create-app`: `--auth-methods` takes `google`, `apple`, `microsoft`, `facebook`, `linkedin`, `github`, `discord` and `passkey`, generating the buttons, the plugins' setup, the Supabase config and the README steps.

## 1.36.0

### Minor Changes

- `@inglorious/firebase` now runs on Capacitor Firebase 9: the peer ranges are `@capacitor-firebase/analytics` and `@capacitor-firebase/messaging` `^9.0.0`, `@capacitor/core` `^9.0.0` and `firebase` `^13.4.0`.

  - Analytics sets every consent in one `setConsent` call, the form version 9 takes (its `ConsentType` is gone). Usage measuring follows the user's choice; advertising stays denied.
  - Push checks support with `isAvailable()`, which also says no on an Android phone without working Google Play services. Tokens still come from `getToken()`, so what the server stores stays an FCM token.

  To upgrade an app, move Capacitor and its plugins to 9 and `firebase` to 13. On iOS the version 9 plugins come through Swift Package Manager only, not CocoaPods.

  New apps from `@inglorious/create-app` start on Capacitor 9 and `firebase` 13.

## 1.35.0

### Minor Changes

- `appUrl(path, nativeOrigin)` from `@inglorious/web/app` builds a link others can open: on the page's origin in a browser, on the App Links domain in a native app, whose own origin is local. The Vite config of new apps sets `import.meta.env.VITE_APP_URL` from `native.appLinks.domain`; in an existing app, add to `define` in `vite.config.js`:

  ```js
  "import.meta.env.VITE_APP_URL": JSON.stringify(
    native?.appLinks?.domain ? `https://${native.appLinks.domain}` : "",
  ),
  ```

  reading `native` from `package.json` next to `version`.

## 1.34.2

### Patch Changes

- Generated apps import `@inglorious/web`'s new subpaths (6.34.0): `app/*` for native and PWA updates, `rendering/hydrate`.

## 1.34.1

### Patch Changes

- Take the defaults for questions no flag answers when there is no terminal (a coding agent, a pipe, `CI` set), instead of exiting without creating the project; the skills CLI then installs with `--yes`

## 1.34.0

### Minor Changes

- With `--ui`, `--analytics` asks for consent with Inglorious UI's `ConsentBanner` instead of a snackbar: allowing and declining look the same, and closing the banner declines. The banner has a title and a close button, with their texts in every language.
- Apps with Inglorious UI import their theme's fonts stylesheet, now that themes no longer load their fonts on their own.

## 1.33.3

### Patch Changes

- New projects come with a `.prettierignore` that leaves `pnpm-lock.yaml` alone, so the pre-commit hook and `pnpm format` no longer rewrite the lockfile in a format pnpm then rewrites back.

## 1.33.2

### Patch Changes

- Recommend the lit-plugin VS Code extension in every template

## 1.33.1

### Patch Changes

- The Store release workflow no longer runs the Git hooks on the build number commit and its push

## 1.33.0

### Minor Changes

- Projects get Husky and lint-staged hooks: ESLint and Prettier on staged files before every commit, `pnpm test` (and `pnpm typecheck` where it exists) before every push. With `--ci`, the Store release workflow also runs by itself when a push to `main` raises the version in `package.json`

## 1.32.2

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance

## 1.32.1

### Patch Changes

- Type the `ts` template's root `App.render` props as the `null` it is mounted with

## 1.32.0

### Minor Changes

- Point `@/` to `src/` in every scaffolded project, and use it for imports from outside a file's folder (`@/store` instead of `../store`). Imports from the same folder or below stay relative. TypeScript projects import their declarations from `#types`, which the `imports` field of `package.json` points to `types/index.d.ts`. JavaScript projects get a `jsconfig.json` so editors resolve `@/`, and `minimal` maps `@/` in its import map

### Patch Changes

- 45e960b: Mention in the README that the StackBlitz templates come with the agent skills installed
- 318f846: Link the StackBlitz versions of the `js` and `ts` templates from the README

## 1.31.1

### Patch Changes

- Load the `minimal` template from jsDelivr, pinned to the latest versions, since unpkg's redirects drop the CORS headers browsers need for modules. Share the scaffolding helpers with create-game.

## 1.31.0

### Minor Changes

- Apps with sign-in or push get `supabase/config.toml` and `supabase/.gitignore`, so `supabase start` works without `supabase init`. The config holds only the project id and, with sign-in, email confirmation and the email templates with the codes, which no longer have to be pasted in by hand.

### Patch Changes

- Mobile apps with sign-in keep the Supabase session in the Keychain or Keystore with `createSecureStorage` from `@inglorious/web/device/storage`, adding `@capgo/capacitor-native-biometric`, instead of the WebView's localStorage, which the OS can clear. Web apps keep localStorage.

## 1.30.1

### Patch Changes

- The README of apps with Edge Functions warns that stopping `pnpm edge` leaves the local stack without functions, answering 503, until `pnpm edge` runs again or the stack restarts.

## 1.30.0

### Minor Changes

- Mobile apps get an app shell: the app bar and the tab bar stay put while only the page scrolls, and from 48rem wide a drawer beside the page lists the same pages instead of the tab bar.

## 1.29.1

### Patch Changes

- The Edge Functions import the same `@inglorious/supabase` as the app, stamped when scaffolding, instead of a range stuck at 0.9; `supabase/functions/deno.json` exempts it from Deno's minimum dependency age, as `pnpm-workspace.yaml` already does for pnpm.

## 1.29.0

### Minor Changes

- Apps with sign-in or push, which both add Edge Functions, get `pnpm edge` to serve them with their logs while editing one, and `pnpm edge:check` to type-check and lint them with Deno. The README asks to commit the `deno.lock` the first check writes.

## 1.28.0

### Minor Changes

- Tests come in two Vitest projects, built on the app's Vite config: `pnpm test` for unit tests, which need no `.env.local`, and `pnpm test:integration` for tests against a real backend. With translations, tests wait for them. The generated Supabase client goes through `backendUrl`, so a phone running the app from the dev server reaches the local stack.

## 1.27.0

### Minor Changes

- Ask mobile apps for their app id (`--app-id`) instead of making up `com.inglorious.*`, and show the project name in words (`walka-walka` is `Walka Walka`, or `--app-name`) in the app bar, page title, PWA manifest and under the icon. Every `js` and `ts` project gets Vitest and a first test. Page transitions work again: `--transitions` registers `withTransitions()` in the store, which a refactor had dropped. An outdated native build's update page now type-checks in TypeScript apps.

## 1.26.2

### Patch Changes

- 81d8e6f: Install the agent skills from `https://inglorious.dev`, which serves only the skill files, published from the monorepo where they now live beside the packages they describe.

## 1.26.1

### Patch Changes

- In `devMode`, a handler that writes to an entity it was not given, such as one read with `api.getEntity()`, throws an error that names it and says to notify that entity instead; the initial state is frozen too. `compute` and `createSelector` are exported from `@inglorious/store`, as its types declared. A handler that throws rolls back its whole update and no longer leaves the store unable to process events. Apps made with `create-app` turn `devMode` on in development.

## 1.26.0

### Minor Changes

- The `watch*` functions are entity types: `Keyboard`, `createAppLinks`, `createBackButton`, `createSystemBars` and `createPwaUpdate` replace `watchKeyboard`, `watchAppLinks`, `watchBackButton`, `watchSystemBars` and `watchPwaUpdate`; `createNativeUpdate` and `createLiveUpdate` take the Capacitor plugins and watch from `create`; `createAuth` follows the session from `create`, replacing `watchAuth`. `mount` resolves to the unsubscribe function and documents `hydrate`. `create-app` registers the types in the store it generates.

## 1.25.0

### Minor Changes

- Generated apps call `inglorious-capacitor version` and `inglorious-supabase vault` instead of copying scripts into `scripts/`, and push apps get `secrets:push` for the function secrets

## 1.24.0

### Minor Changes

- Mobile apps get `mobile:dev:ios` and `mobile:dev:android` for live reload on a device, and `--ci` generates a GitHub Actions workflow that builds and uploads both apps to TestFlight and Google Play's internal track

## 1.23.3

### Patch Changes

- New apps get a `pnpm-workspace.yaml`, so they install with pnpm's defaults: `@inglorious/*` packages are taken the day they are published, and Firebase's install scripts are allowed when the app uses Firebase.
- Imports follow `@inglorious/web` grouping its device features under `@inglorious/web/device`.

## 1.23.2

### Patch Changes

- Imports and docs follow `@inglorious/web` moving its native modules under `@inglorious/web/native`.

## 1.23.1

### Patch Changes

- Mobile apps ignore `listing-assets/`, the generated store listing images

## 1.23.0

### Minor Changes

- `inglorious-capacitor listing-assets` captures store screenshots of the running app for every store size and language from `listing.config.js`, and makes the promotional images (Google Play's feature graphic, a header and a search results card, in each language) and Google Play's 512px icon; `create-app --mobile` adds the `mobile:listing-assets` script and a starting `listing.config.js`

### Patch Changes

- `configure` removes the advertising ID permissions that Firebase Analytics merges into the Android app, so Play Console's advertising ID declaration can be "No"

## 1.22.0

### Minor Changes

- The generated analytics consent and push prompt keep their answers with `withStorage`, as a copy of the entity.

## 1.21.0

### Minor Changes

- Add `--auth` and `--auth-methods=password,code`: a sign-in screen with Supabase Auth, password reset, a profile page with sign-out and account deletion (in the app bar without routing), the `erase-account` Edge Function and email templates with codes. A JSX app without imports no longer starts with blank lines.

## 1.20.0

### Minor Changes

- Apps with Inglorious UI or mobile support call `watchKeyboard()`, so sheets and toasts stay above the on-screen keyboard. Mobile apps add `@capacitor/haptics` and hand it to `haptics` from `@inglorious/web/haptics`.

## 1.19.0

### Minor Changes

- Mobile apps set up their native projects from `native` in `package.json` through `@inglorious/capacitor`: `pnpm mobile:sync` applies App Links, the iOS signing team, iOS swipe back (on with routing), push, Analytics consent, permissions and the Firebase files, which no longer need Xcode or manual copies, and writes both `.well-known` files, which `vercel.json` serves as JSON. `mobile:init:*` start each native project with the app's logo as icon and splash screen, `pnpm mobile:assets` remakes them, and every mobile app keeps its status bar readable with `watchSystemBars`. `scripts/analytics-off-native.mjs` is gone.

## 1.18.0

### Minor Changes

- Mobile apps with routing call `watchBackButton`, so Android's back button and back gesture close the app from a top-level page, and the tab bar navigates with `replace: true` instead of piling up history.

## 1.17.0

### Minor Changes

- Mobile apps with push notifications now update their web code without the stores: `pnpm live:release` publishes a signed bundle to Supabase Storage, and the installed apps switch to it the next time they go to the background.

## 1.16.1

### Patch Changes

- The templates' `vercel.json` skips branches with a slash in their name too (`dependabot/...`): `"**": false` instead of `"*": false`.

## 1.16.0

### Minor Changes

- With Inglorious UI, generated apps register the `Toast` type and render its `toast` entity beside the app, so `api.notify("#toast:show", { message, color })` shows a toast from anywhere.

## 1.15.0

### Minor Changes

- Every template ships a `vercel.json` that deploys only the `main` branch, so pull requests and other branches don't use up Vercel's deployment limit. Change `main` there if your production branch has another name.

## 1.14.0

### Minor Changes

- Every generated project except `minimal` gets `.github/dependabot.yml`: weekly dependency updates, grouped into one pull request for `@inglorious/*` and one for everything else.

## 1.13.0

### Minor Changes

- `@inglorious/web/app-links` opens Universal Links and App Links in the router: `watchAppLinks(App, store)` sends the router to the link that started a native app, and to links that arrive while it runs.

  `create-app --mobile` generates `public/.well-known/apple-app-site-association` and, with routing, calls `watchAppLinks`. The README lists the steps left to the developer: the Team ID, the Associated Domains capability, and serving the file as JSON.

## 1.12.0

### Minor Changes

- With `--mobile` and `--push`, generate mandatory native updates: the `app_versions` table, a `NativeUpdate` page that blocks builds below its minimum, and the README steps to raise it.

### Patch Changes

- Install the `app-recipe` skill with the other agent skills.

## 1.11.0

### Minor Changes

- Generated TypeScript apps check their events: `types/index.d.ts` reads `AppEvents` from the app's own type aliases and from the library types it uses (`RouterType`, `I18nType`, `AnalyticsType`, `PushPromptType`), and `AppApi` and the store take it, so a misspelled event or a wrong payload is a compile error.

## 1.10.0

### Minor Changes

- Generated apps group their code by where it belongs, not by whether it talks to the store:

  - The shell is `src/app/index` with its stylesheet in `src/app/style.css`, and the shell's own pieces live beside it: the analytics and push prompts in `src/app/analytics/` and `src/app/push-prompt/`.
  - With routing, each screen is a folder in `src/views/`: `src/views/home/` and `src/views/about/`. Without routing, the home screen is a piece of the shell, in `src/app/home/`.
  - A piece lives with what renders it: the messages are in the home screen's `message/` folder, or in `src/app/message/` in the hello world.
  - Nothing is called `src/types/` anymore: in a TypeScript app, `types/` holds only type definitions. `types/vite-end.d.ts` is now `types/vite-env.d.ts`, the name Vite uses.

## 1.9.1

### Patch Changes

- New projects ignore the `skills` folder inside any root dot-folder (`.agents/skills/`, `.claude/skills/`, `.cursor/skills/` and so on), where the skills CLI installs agent skills. The rest of each agent folder, such as `.claude/settings.json`, can still be committed, and `skills-lock.json` stays tracked.

## 1.9.0

### Minor Changes

- Apps are versioned with Changesets, and the Vite config hands the version to the app as `import.meta.env.VITE_APP_VERSION`. Mobile apps also get `pnpm mobile:release`, which copies the version into the iOS and Android projects, raises the build number they share, and builds with `.env` taking precedence over `.env.local`.

## 1.8.1

### Patch Changes

- Scaffold projects with pnpm 12.15.0 as their package manager, and TypeScript projects with Node 26 types

## 1.8.0

### Minor Changes

- Two new opt-in features for the JavaScript and TypeScript Vite templates, in every syntax, with their setup steps in the new project's README. `--analytics` adds Google Analytics for Firebase behind a consent prompt: nothing loads before a yes, and with `--mobile` a `capacitor:sync:after` hook keeps the native apps from measuring before consent. `--push` adds Firebase Cloud Messaging with a permission prompt, a service worker, and the Supabase side of sending: a token table, a `notifications` table whose rows are the pushes, and the `push-notify` edge function. It turns on PWA support, so `--push --no-pwa` is refused. Agent skills now include `firebase` and `supabase` when used.

## 1.7.1

### Patch Changes

- Apps with page transitions add `withTransitions()` to the store's middlewares instead of wrapping the store passed to `mount`.

## 1.7.0

### Minor Changes

- The Material theme is now two: `themes/material-ui.css` (`iw-theme-material-ui`) follows Material UI, and the new `themes/material-3.css` (`iw-theme-material-3`) follows Material Design 3. `themes/material.css` and `iw-theme-material` are gone, and create-app's `--theme` takes `material-ui` or `material-3` instead of `material`.

  Two iOS themes are new too: `themes/ios-18.css` (`iw-theme-ios-18`) follows the flat iOS of versions 7 to 18, with grouped cards on grey, the green switch, segmented-control tabs, a translucent tab bar, and alerts whose actions are text buttons; `themes/ios-26.css` (`iw-theme-ios-26`) follows Liquid Glass, with glass menus, dialogs, tooltips, snackbars and a floating tab bar, capsule buttons, the capsule switch and larger corners. Both use San Francisco on Apple devices and Inter elsewhere, and create-app's `--theme` takes them as `ios-18` and `ios-26`.

  The themes follow their originals more closely. Material UI takes its defaults: Roboto, its palette, 4px corners, elevation shadows, outlined text fields, its switch, filled chips, and surface-colored app bars in dark mode. Material 3 takes the baseline scheme and shapes: pill buttons with a tonal default, filled text fields, its switch and tabs, outlined chips, elevated cards, dialogs with extra large corners, and inverse-surface tooltips and snackbars. Bootstrap takes Bootstrap 5's: its palette and dark color mode, radii, button sizes and focus rings, nav tabs, its switch, bold badges, subtle alerts, and cards and modals with ruled headers and footers. An Input now has its theme's background when it is not hovered or focused, as a Select and a Textarea do.

## 1.6.0

### Minor Changes

- The SSX templates come in JSX and Vue too, so `--template=ssx-js --syntax=jsx` (or `vue`) no longer fails on a missing template. JSX pages are `.jsx`/`.tsx` files; a Vue page is a module that re-exports its `.vue` file's type next to its `metadata`.

### Patch Changes

- The SSX TypeScript templates lint their TypeScript, with typescript-eslint on TypeScript 6's API beside TypeScript 7, as the Vite TypeScript templates do. Every template's README now names its language and syntax and lists its own files, and every template's package has its own name.

## 1.5.0

### Minor Changes

- Asks whether to add agent skills (`--skills` / `--no-skills`), and installs the Inglorious Forge skills that match the project's template, syntax and features with the skills CLI.

## 1.4.3

### Patch Changes

- PWA projects update once installed. The generated worker was never told to take over, so a new version waited for every tab of the app to close, which for a PWA installed on a phone is never. `src/pwa` now registers the worker with `watchPwaUpdate` from `@inglorious/web/pwa`, and `vite.config` asks for `registerType: "prompt"`, the mode that matches it.

## 1.4.2

### Patch Changes

- The JSX and TypeScript templates install the ESLint plugins their config needs, now that `@inglorious/eslint-config` no longer installs them for every project.

## 1.4.1

### Patch Changes

- Source files read top-down: the functions a module exports come first, and the helpers they use are defined below them. Modules import other files of their own package by relative path rather than by the package's name. Behaviour is unchanged.

## 1.4.0

### Minor Changes

- TypeScript apps type themselves with no casts: `types/index.d.ts` declares each type's events and payloads as a `type` alias (`MessageType`), types are written `const Message: MessageType = { ... }`, and the store takes `types: { Message }`. `AppType<TEntity>` is exported as a shorthand, for `{ ... } satisfies AppType<MessageEntity>`. The PWA registration references only `vite-plugin-pwa/vanillajs`, whose typings do not replace JSX's.

## 1.3.0

### Minor Changes

- - The project name can be passed as the first argument, and the template and syntax as `--template` and `--syntax`, so a project can be created without any prompt.
  - TypeScript templates install `typescript` as TypeScript 6 (`@typescript/typescript6`) and TypeScript 7 as `@typescript/native`: TypeScript 7 has no JavaScript API, which typescript-eslint and the Capacitor CLI need. `tsc` is still TypeScript 7.
  - Fix a lint warning in the TSX template and a type error in the TypeScript Vue template.

## 1.2.0

### Minor Changes

- bae1af1: The CLI asks about the app's features: Inglorious UI and its theme, a mobile app, routing, page transitions, icon packs (Material Symbols, Font Awesome, Lucide) and translation into several languages, with a flag for each. For lit-html apps it generates the matching source: an app shell, pages, routes, a store, catalogues and a language picker, in JavaScript or TypeScript, already formatted and lint-clean. PWA projects no longer come out with misformatted `vite.config` and `main` files.
- df12e37: The app's features are generated for JSX and Vue too, not only lit-html: the same app shell, pages, store, catalogues and icons, written in the syntax chosen. Also fixed: mobile support no longer replaces a TypeScript template's own `typescript` version, and the TSX template imports its types from the right path.

### Patch Changes

- Fixes to the generated apps:

  - The store creates the app's singletons (pages, router, i18n) with `autoCreateEntities`, so `entities` only lists the messages.
  - The language picker is named for assistive tech through `Select`'s `ariaLabel`.
  - In TSX, the language picker's and the tabs' `onChange` parameters are typed instead of `any`.
  - JSX uses `className` and keys the language options, so JavaScript JSX apps pass the React lint rules.
  - Pages no longer declare an `entity` parameter they do not use, which failed lint.
  - TypeScript Vue apps type their middlewares, and their ESLint config no longer tries to parse `.vue` files.
  - TypeScript templates depend on `jiti`, which ESLint needs to load `eslint.config.ts`; it used to come only with PWA support.
  - Vite configs include `@inglorious/vite-plugin-hmr`, which the apps already depended on but did not use.
  - SSX apps build: they depend on `@inglorious/store`, which their client bundle imports, and TypeScript ones on `typescript`. Their config sets the favicon to the logo, and the JavaScript one's type annotation points at `@inglorious/ssx`.
  - Mobile apps add `capacitor.config.ts` to `tsconfig.node.json`, so it is type-checked and linted.
  - Templates use the latest version of every dependency, among them TypeScript 7, Vite 8.3, vite-plugin-pwa 2, Capacitor 8.5.3 and, for SSX, KaTeX 0.19, Mermaid 12 and markdown-it 15. `@types/node` stays on Node 22, the oldest version the apps support.
  - Generated TypeScript passes TypeScript 7's default `strict` mode: the native language picker's change handler is typed, and optional entity fields are checked.

## 1.1.2

### Patch Changes

- Add HMR Vite plugin

## 1.1.1

### Patch Changes

- Improve hybrid mobile app creation

## 1.1.0

### Minor Changes

- Add PWA and hybrid mobile support

## 1.0.2

### Patch Changes

- Fix Markdown hydration in SSX apps

## 1.0.1

### Patch Changes

- Fix entity binding in Vue plugin

## 1.0.0

### Major Changes

- Use PascalCase for type names

## 0.5.1

### Patch Changes

- Improve scaffolded apps and docs

## 0.5.0

### Minor Changes

- Add Vue support in app scaffolder

## 0.4.0

### Minor Changes

- Allow JSX syntax when scaffolding app

## 0.3.5

### Patch Changes

- Add TSX web todomvc example

## 0.3.4

### Patch Changes

- Fix TypeScript errors on scaffolded TS project

## 0.3.3

### Patch Changes

- Add Inglorious Web TS example

## 0.3.2

### Patch Changes

- Fix SSX site config type import

## 0.3.1

### Patch Changes

- Fix TS support in SSX and upgrade Storybook

## 0.3.0

### Minor Changes

- Add SSX templates to create-app

## 0.2.2

### Patch Changes

- Add missing Vite preview scripts

## 0.2.1

### Patch Changes

- Minify template literals for better client-side performance

## 0.2.0

### Minor Changes

- Create new Inglorious Logo package

## 0.1.2

### Patch Changes

- Fix ESLint not included and remove reactive selectors

## 0.1.1

### Patch Changes

- Add minimal app template

## 0.1.0

### Minor Changes

- Add app scaffolding tool

## 1.0.5

### Patch Changes

- Fix game scaling on mobile devices

## 1.0.4

### Patch Changes

- Add eager mode by default on store

## 1.0.3

### Patch Changes

- Create react-store package

## 1.0.2

### Patch Changes

- Support eager and lazy loading of images

## 1.0.1

### Patch Changes

- Show spinner while scaffolding game

## 1.0.0

### Major Changes

- Create game scaffolding tool
