---
name: create-app
description: Scaffolding new Inglorious Web and SSX projects with create-app and its flags.
---

# @inglorious/create-app

Docs: https://inglorious.dev/create-app/ (options, mobile workflow, services and adapters).

`pnpm create @inglorious/app` (or npm/yarn). Answer everything with flags to skip all prompts; don't pipe keystrokes. Without a terminal (agents, `CI`) missing flags take their defaults:

```bash
npm create @inglorious/app@latest -- my-app --template=ts --syntax=jsx --ui --theme=material-3 --routing --transitions --icons=material --languages=en,it --no-mobile --no-analytics --no-push --no-pwa --skills
```

- `--template=minimal|js|ts|ssx-js|ssx-ts`, `--syntax=lit-html|jsx|vue`.
- `--app-name="My App"`: the name people see (app bar, `<title>`, PWA manifest, `appName`), by default the project name in words (`my-app` → `My App`); never asked.
- Vite templates: `--ui`, `--theme=inglorious|material-ui|material-3|bootstrap|ios-18|ios-26`, `--mobile` (Capacitor; asks `--app-id=com.example.myapp`, the reverse-domain id in `capacitor.config.ts`, letters/digits/underscores per part, fixed after the first store release; pass it to skip the prompt), `--ci` (with `--mobile`: `.github/workflows/store-release.yml`, a GitHub Actions workflow that runs when a push to `main` raises the version in `package.json` (or by hand, to re-upload the same version), commits the next build number, archives on macOS and uploads to TestFlight with an App Store Connect API key, and uploads a signed bundle to Play's internal track; secrets listed in the generated README), `--routing`, `--transitions`, `--icons=material,fontawesome,lucide`, `--i18n`/`--languages=en,it` (first is default), `--analytics` (Firebase, consent prompt: with `--ui` a `ConsentBanner`, where allowing and declining look the same and closing declines), `--auth`/`--auth-methods=password,code,google,apple,microsoft,facebook,linkedin,github,discord,passkey` (Supabase Auth; `microsoft`, `facebook`, `linkedin`, `github`, `discord` redirect through Supabase with no app keys: `[auth.external.azure|facebook|linkedin_oidc|github|discord]` and `[auth] additional_redirect_urls` (`http://localhost:5173/**`, with `--mobile` `<app id>://**`), and with `--mobile` `socialLogin.callbackScheme` = the app id, `native.urlSchemes: [<app id>]` and the `SocialLogin` plugin; `google`/`apple` add `@capgo/capacitor-social-login` (web too), `socialLogin` in `src/api/auth`, `VITE_GOOGLE_WEB_CLIENT_ID`, `VITE_GOOGLE_IOS_CLIENT_ID` (mobile), `VITE_APPLE_SERVICES_ID`, `[auth.external.*]` from `supabase/.env` (keys listed in `supabase/.env.example`), generated `enabled = false` (a provider's button shows once it is on in Supabase, read from Auth's settings; asked, every provider is preselected); any provider adds `[auth] enable_manual_linking = true` and a ways-in section on the `/ways-in` page, or beside Sign out without routing (each offered provider from `entity.identities`: with `--ui` a `ConnectedAccounts` switch, off-limits for the last one; without, Connect/Disconnect buttons); with `--ui`, the provider buttons and switches show `@iconify-icons/logos` logos and Apple's button is `color: "contrast"`; `--mobile` needs `apple` with any other provider (rule 4.8) and one method besides `apple` and `passkey` (no Apple on Android); `passkey` needs another method, lists the account's passkeys there too (with `--ui` a `PasskeyList`), each with Remove (`passkeyRemove`), with an Add a passkey button, adds `[auth.passkey]`/`[auth.webauthn]` for localhost and, with `--mobile`, `@capgo/capacitor-passkey` and `plugins.CapacitorPasskey.origin` in `capacitor.config.ts`; `apple` with `--mobile` sets `native.ios.entitlements` for Sign in with Apple; `apple` adds `appleTokenFunction: "apple-token"` in `src/api/auth`, the `apple-token` function (`saveAppleToken`, `revokeAppleTokens` for `{ revoke: true }` after Apple is disconnected), an `apple_tokens` migration and `apple: appleKeyFromEnv()` in `erase-account` (secrets `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` in `supabase/functions/.env`; without them nothing is kept or revoked); `src/app/auth` screen shown by `renderApp` in `src/main` until signed in (with `--ui` each step a `SignInForm`, passwords a `PasswordInput` on `isPasswordVisible`/`passwordVisibilityChange`, the other ways a `SignInOptions`), with routing the lit-html pages `src/views/profile` (`Profile` entity `profile`: `name`, `avatarPath`, `load` with the user and `clear` from `src/main` on `onAuthStateChange`, edit, Sign out, Delete account; with `--ui` a photo through `handleCrop` and `userFiles`), `src/views/preferences` (with i18n, analytics or push: language, usage statistics, `pushPrompt.permission`) and `src/views/ways-in` (with a provider or passkey), `src/api/profile`, a `profiles` table (own row only) and with `--ui` an `avatars` bucket listed in `USER_BUCKETS`, `AuthAlert` exported by `src/app/auth` for errors; without routing Sign out, Delete account and the rest in the app bar, `erase-account` function, `supabase/templates` with codes; with `--mobile`, `src/api/supabase` keeps the session in the Keychain/Keystore via `createSecureStorage({ plugin: NativeBiometric })` and adds `@capgo/capacitor-native-biometric`), `--push` (FCM + Supabase sending, enables PWA; asks with a `PromptBar` with `--ui`), `--pwa`. `--push` and `apple` list their function secrets, commented out, in `supabase/functions/.env.example`. Each has a `--no-` form. `--mobile` with `--push` adds mandatory native updates (`app_versions` table, `NativeUpdate` page, with `--ui` an `UpdateRequired`) and live updates (`LiveUpdate` type in `src/store`, `live-updates` bucket, `pnpm live:keys` once, `pnpm live:release`; raise `liveUpdate.minBuild` in `package.json` on native changes). With `--ui`, the app registers `Toast` and renders the `toast` entity: `api.notify("#toast:show", { message, color })`. Every template has a `vercel.json` deploying only `main`. Every non-minimal project gets Husky hooks (`.husky/pre-commit`: `lint-staged`, ESLint `--max-warnings=0` and Prettier on staged files; `.husky/pre-push`: `pnpm test` in `js`/`ts`, absent in SSX), `.github/dependabot.yml` (weekly, grouped: `@inglorious/*` and the rest) and `pnpm-workspace.yaml` (`minimumReleaseAgeExclude: @inglorious/*`; `allowBuilds` for `@firebase/util` and `protobufjs` with Firebase). `--ui` and `--mobile` register the `Keyboard` type. `--mobile` adds `@capacitor/haptics`, registers `SystemBars`, calls `haptics.use(Haptics)` and, with `--routing`, registers `AppLinks` and `BackButton` (its entity's `rootPaths` are the pages: back on one closes the Android app; tabs navigate with `replace: true`). With `--ui`, `--mobile` and `--routing`, `App` is a shell (`src/app/style.css`): only `main` scrolls; the pages are one `tabs` list rendered as a `BottomNavigation` in the footer and, from 48rem, a permanent `Drawer` (`.app-drawer`) beside the page that hides the footer. `--pwa` registers `PwaUpdate`. With `--pwa` or live updates, `UpdateBar` in `src/common/update-bar` (a `Snackbar` with `--ui`) offers a ready version with `pwaUpdateApply`/`liveUpdateApply`; `renderPrompts` shows it after the consent and before the push prompt, `src/main` renders it when there are no prompts.
- Every Vite project gets Vitest and `index.test.*` beside the example Message type, using `trigger` from `@inglorious/web/test`. `vitest.config` merges `vite.config` (so JSX and Vue compile) with two projects: `unit` (`pnpm test`, `pnpm test:watch`) and `integration` (`*.integration.test.*`, `pnpm test:integration`, against a real backend). With i18n, `src/testing/setup` awaits `ready`; with Supabase, unit tests get placeholder `VITE_SUPABASE_*` values. The Supabase client goes through `backendUrl`, so a phone reaches the local stack.
- With sign-in or push, `supabase/config.toml` holds only what differs from the CLI's defaults (`project_id`; with sign-in, `enable_confirmations` and the three email templates) and `supabase/.gitignore` ignores `.branches` and `.temp`: `supabase start` works without `supabase init`. Both add Edge Functions: `pnpm edge` (`supabase functions serve`: logs in the terminal, reload on save; `supabase start` already serves them, but stopping `pnpm edge` removes the stack's functions too: calls answer 503 until `pnpm edge` runs again or `supabase stop && supabase start`) and `pnpm edge:check` (`inglorious-supabase edge-imports`, pinning the functions' `@inglorious/supabase/edge` imports to the installed version, then `deno check` + `deno lint` in `supabase/functions`; commit the `deno.lock` it writes). The functions import `npm:@inglorious/supabase@<the app's version>/edge`, stamped at scaffold time; `supabase/functions/deno.json` exempts it from Deno's one-day minimum dependency age, as `pnpm-workspace.yaml` does for pnpm.
- `--skills` installs the matching Forge skills via the skills CLI.

## Native projects

Never hand-edit `android/` or `ios/` for something `native` in `package.json` covers: `inglorious-capacitor configure` (`@inglorious/capacitor`, the `capacitor:sync:after` hook) rewrites them on every `cap sync`, idempotently.

```json
"native": {
  "appLinks": { "domain": "app.example.com", "paths": ["/", "/jobs*"], "exclude": ["#*access_token*"] },
  "urlSchemes": ["com.example.app"],
  "ios": { "teamId": "ABCDE12345", "swipeBack": true, "infoPlist": { "NSMicrophoneUsageDescription": "…" }, "entitlements": { "com.apple.developer.applesignin": ["Default"] } },
  "android": { "sha256": ["AA:…"], "permissions": ["android.permission.RECORD_AUDIO"] },
  "assets": { "background": "#ffffff", "backgroundDark": "#121212", "iconScale": 0.6, "splashScale": 0.3 }
}
```

`configure` also writes `PrivacyInfo.xcprivacy`: the required-reason APIs of known plugins that don't declare them (live update's `UserDefaults`), plus `ios.privacyManifest` (Apple's keys). Image file inputs offer the camera on iOS: add `NSCameraUsageDescription` to `infoPlist`, or the app closes.

- Passkeys: `plugins.CapacitorPasskey.origin` in the Capacitor config adds `webcredentials` to `apple-app-site-association` (with `teamId`) and `get_login_creds` to `assetlinks.json` (with `sha256`); the plugin's own hook adds the domain to the native projects. Android passkeys sign with `android:apk-key-hash:<base64url SHA-256>`: `inglorious-capacitor passkey-origins` prints every origin to add to Supabase's WebAuthn origins.
- `ios.entitlements`: merged into the app's entitlements.
- `urlSchemes`: URL schemes that open the app (its id, for redirect sign-ins; Google's iOS `com.googleusercontent.apps.…`): `CFBundleURLTypes` entries next to the existing ones, and an Android `VIEW`/`BROWSABLE` intent filter each.
- `appLinks`: Associated Domains + Android intent filter (`/x*` = prefix); with `teamId`/`sha256`, writes `public/.well-known/apple-app-site-association`/`assetlinks.json`. `exclude` (paths or `#` fragments) is iOS only.
- `ios.swipeBack` (on with routing): WebKit's edge-swipe back, via a generated `MainViewController` set in `Main.storyboard`; an existing controller is left alone (warns if it lacks `allowsBackForwardNavigationGestures`).
- Detected from dependencies: `@capacitor-firebase/messaging` → push entitlement, `remote-notification`, AppDelegate methods; `@capacitor-firebase/analytics` → collection off until consent.
- `google-services.json` and `GoogleService-Info.plist` live in the project root; the hook copies them in (and adds the plist to the Xcode target).
- `pnpm mobile:release` runs `inglorious-capacitor version` (package.json version into both projects, shared build number +1), then `build:release` and `cap sync`; `--push` apps get `secrets:push` and `vault:push` (`inglorious-supabase secrets`/`vault`). No scripts are copied into the project.
- `pnpm mobile:dev:ios`/`:android` (`inglorious-capacitor dev <platform> [cap run options]`): Vite on the network (`--host`) plus `cap run --url` at the computer's network address, so saves reload on the device; builds `webDir` first if empty.
- `pnpm mobile:assets` (`inglorious-capacitor assets [--ios] [--android]`) makes icons and light/dark splash screens from `public/logo.svg`/`.png`; `mobile:init:*` run it after `cap add`.
- `pnpm mobile:listing-assets` (`inglorious-capacitor listing-assets`) captures the running app's screens from `listing.config.js` at every store size and locale into `listing-assets/`, plus the promo images (`promo`: feature graphic, header, search results card) per locale and Play's 512px icon. It needs Chrome installed.

## Generated layout

- `src/app/`: shell (`index`, `style.css`) and its pieces (analytics, push prompts). With `--ui --mobile --routing`, `src/app/shell/` has the `Shell` type (drawer open, hidden or collapsed) and the app bar's `MenuButton` and `Title`: tabs under 48rem, a drawer over the page up to 64rem, beside it from there.
- `src/views/<screen>/` with routing; otherwise `src/app/home/`.
- `src/common/`, `src/api/`, `src/store/`, `src/i18n/`: shared code.
- `types/`: type definitions only (`index.d.ts`, `vite-env.d.ts`), imported as `#types` (`imports` in `package.json`).
- `@/` points to `src/` (`vite.config`, SSX itself, `tsconfig.json`/`jsconfig.json`, the import map in `minimal`). Imports across folders use it (`@/i18n`, `@/views/home`), imports within a folder stay relative (`./message`).

## TypeScript

Two TypeScripts side by side; keep both (pointing `typescript` at 7 breaks lint):

```json
"typescript": "npm:@typescript/typescript6@^6.0.2",
"@typescript/native": "npm:typescript@^7.0.2"
```

Needs `@inglorious/eslint-config` ≥ 1.1.3.

`types/index.d.ts` declares `AppEntity`, `AppState`, `AppApi`, `AppEvents` and a type alias per type (`MessageType`), written `export const Message: MessageType = {...}`. A new entity type goes in `AppEntity`, `AppState` and `AppEvents`; see the [store skill](../store/SKILL.md).
