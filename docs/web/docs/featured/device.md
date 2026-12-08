---
title: Device
description: What the phone or browser can sense or do, as entity types and helpers, with Capacitor plugins in a native app
---

# Device

`@inglorious/web/device/*` holds what the phone or browser can sense or do. Each works in a browser through its web API. In a native app, the ones that have a Capacitor plugin use it, once you hand it over as `plugin`.

Entity types keep their state serializable: listeners, observers and watches stay outside the entity.

## Sensors

- [Compass](./compass.md): heading from the device's orientation
- [Geolocation](./geolocation.md): the device's position, through `@capacitor/geolocation` in a native app
- [ElementSize](./element-size.md): an element's size, through `ResizeObserver`
- [MediaQuery](./media-query.md): whether a media query matches
- [NetworkStatus](./network-status.md): online or offline
- [PageVisibility](./page-visibility.md): whether the page is visible
- [Keyboard](./keyboard.md): whether the on-screen keyboard is up, and how much it covers

Most sensors have `isSupported`, and the ones that follow changes have `isWatching` with watch and unwatch events, scoped to the entity. A type that needs nothing from outside is a plain object (`Keyboard`, `Compass`); one that needs a plugin or an adapter is made by a `createX({ plugin })` factory. Each starts in `create`, stops in `destroy`, and keeps its handles in a closure, never in the entity.

## Actions and features

- [AudioPlayer](./audio-player.md): a song, a podcast or a recording, with lock-screen controls
- [Share](./share.md): the system's share sheet, a download or a copied link, through `@capacitor/share` in a native app
- [Haptics](./haptics.md): taps the user can feel, through `@capacitor/haptics` in a native app
- [Local Notifications](./local-notifications.md): reminders at a given time, through `@capacitor/local-notifications` in a native app
- [Biometrics](./biometrics.md): unlocking with Face ID or a fingerprint, through `@capgo/capacitor-native-biometric`, in a native app only
- [Storage](./storage.md): Preferences and the Keychain, for `withStorage` and Supabase, through `@capacitor/preferences` and `@capgo/capacitor-native-biometric` in a native app

The ones with no plugin named use the browser's own APIs, in a native app too.

## Example

```javascript
import { createStore } from "@inglorious/store"
import { MediaQuery } from "@inglorious/web/device/media-query"

const store = createStore({
  types: { MediaQuery },
  autoCreateEntities: true,
})

if (store.getEntity("mediaQuery").matches) {
  // render the desktop layout
}
```
