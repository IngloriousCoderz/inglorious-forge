---
title: Push
description: Asking a device for push notifications and keeping it registered
---

# Push

`createPushPrompt` returns the type that asks a device for push notifications and keeps it registered. It knows nothing about the push service: an adapter does that part.

## Why a prompt of your own

A device shows its permission dialog only so many times, and a refusal there may be for good. So the type asks in the app's own words first. Its entity's `isOpen` is a prompt for the app to render. A yes brings up the system's dialog. A no sets the entity's `isDeclined`, so the prompt never comes back (keep it between visits with `withStorage(["isDeclined"])` from `@inglorious/store/storage`); allowing pushes later in the system's settings still registers the device.

## Setup

```javascript
import { withStorage } from "@inglorious/store/storage"
import { createPushPrompt } from "@inglorious/web/push"

const prompt = createPushPrompt({ adapter: fcm })

const types = {
  PushPrompt: [
    {
      ...prompt,
      // The app says when there is someone to register for.
      sessionStart: prompt.pushStart,
      sessionEnd: prompt.pushStop,
      render(entity, api) {
        if (!entity.isOpen) return ""
        return html`<p>
          Turn on notifications?
          <button @click=${() => api.notify("#pushPrompt:pushAsk")}>Yes</button>
          <button @click=${() => api.notify("#pushPrompt:pushDecline")}>
            Not now
          </button>
        </p>`
      },
    },
    withStorage(["isDeclined"]),
  ],
}

const entities = { pushPrompt: { type: "PushPrompt" } }
```

## Events

- `pushStart`: checks the permission. Granted, it registers the device; not yet answered, it opens the prompt. Send it at sign-in.
- `pushStop`: closes the prompt. Send it at sign-out.
- `pushAsk`: the prompt's yes. Notify it from the tap itself: a browser shows its dialog only within one.
- `pushDecline`: the prompt's no: sets `isDeclined`.
- `pushCheck`: reads the device's permission again. Send it when a preferences page opens, since it may have changed in the system's settings.

## Entity state

- `isOpen`: the prompt is showing.
- `isActive`: between `pushStart` and `pushStop`.
- `isDeclined`: the prompt was declined, and never opens again.
- `permission`: what the device allows, `"granted"`, `"denied"` or `"prompt"`, or `"unsupported"` where pushes can't arrive; `null` until it is known. A preferences page can show it, with a button that sends `pushAsk` while it is `"prompt"`.

## The adapter

`@inglorious/firebase/push` has one for Firebase Cloud Messaging, in the browser and in Capacitor apps. Writing your own takes five functions:

```javascript
const fcm = {
  isSupported: async () => true,
  permission: async () => "granted", // or "denied", "prompt"
  request: () => Notification.requestPermission(), // first, before any await
  register: async () => {
    const token = await getToken()
    await saveToken(token)
  },
  // Optional: taps on pushes the system showed (native apps).
  onTap: (listener) => onNotificationTap((data) => listener(data.url)),
}
```

`register` runs at every start, so a token the service rotated is stored again. Unregistering belongs at sign-out, before the session ends, while the user can still delete their own token.

A tapped push's `url` opens with `#router:navigate`; pass `onTap(url, api)` to `createPushPrompt` to handle it differently. In a browser, taps are the service worker's.
