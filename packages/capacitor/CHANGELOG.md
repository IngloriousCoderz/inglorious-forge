# @inglorious/capacitor

## 0.7.0

### Minor Changes

- `inglorious-capacitor dev` runs on Capacitor 9, which dropped `cap run --live-reload`: it now runs `cap run --url http://<this computer's address>:<port>`, with the computer's first address on the local network. It needs `@capacitor/cli` 9.

## 0.6.0

### Minor Changes

- `inglorious-capacitor screenshots [scenario...]` plays the scenarios of `screenshots.config.js` in Chrome on the project's Vite dev server and saves screenshots of them, failing if a page logs an error

## 0.5.2

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance

## 0.5.1

### Patch Changes

- f53569a: Imports `plist` by its named exports, which plist 5 requires: iOS configuration no longer fails on `plist.build`.

## 0.5.0

### Minor Changes

- `inglorious-capacitor version` copies the version in `package.json` into both native projects and raises their shared build number

## 0.4.0

### Minor Changes

- `inglorious-capacitor dev <ios|android>` runs the app on a device or emulator with live reload from the Vite dev server

## 0.3.0

### Minor Changes

- `configure` writes the iOS privacy manifest (`PrivacyInfo.xcprivacy`) as a bundle resource: the required-reason APIs of known plugins that declare none of their own (`@capawesome/capacitor-live-update` and its `UserDefaults`), plus `native.ios.privacyManifest`, merged with the manifest already there.

## 0.2.0

### Minor Changes

- `inglorious-capacitor listing-assets` captures store screenshots of the running app for every store size and language from `listing.config.js`, and makes the promotional images (Google Play's feature graphic, a header and a search results card, in each language) and Google Play's 512px icon; `create-app --mobile` adds the `mobile:listing-assets` script and a starting `listing.config.js`
- `configure` removes the advertising ID permissions that Firebase Analytics merges into the Android app, so Play Console's advertising ID declaration can be "No"

## 0.1.1

### Patch Changes

- `configure` no longer rewrites `public/.well-known` files that only differ in formatting, so a formatter and `cap sync` don't undo each other.

## 0.1.0

### Minor Changes

- New package: native setup for Capacitor apps, written once in the `native` key of `package.json`. `inglorious-capacitor configure`, run as the `capacitor:sync:after` hook, writes App Links and Universal Links (intent filter, Associated Domains, `public/.well-known` files), the iOS signing team, iOS swipe back (`ios.swipeBack`), push (entitlement, background mode, AppDelegate methods), Analytics off until consent, Info.plist entries, Android permissions and the Firebase files into `android/` and `ios/`, and changes nothing when run again. `inglorious-capacitor assets` makes every icon and splash screen, light and dark, from one logo.
