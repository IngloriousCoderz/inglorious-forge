---
title: App Links
description: "Opening the installed app from links to its domain"
---

# App Links

With Universal Links (iOS) and App Links (Android), a link to the app's domain opens the installed app instead of the browser. The `AppLinks` type sends the router to that link's path, both for the link that started the app and for links that arrive while it runs. It does nothing outside a native app.

```javascript
import { App } from "@capacitor/app"
import { createAppLinks } from "@inglorious/web/app/app-links"

const types = { AppLinks: createAppLinks({ plugin: App }) }
const entities = { appLinks: { type: "AppLinks" } }
```

`router` in the config names a router entity other than `router`; the entity's `url` is the last link opened.

The operating system opens the app only when the domain vouches for it: iOS reads `/.well-known/apple-app-site-association` and Android `/.well-known/assetlinks.json`, and the app declares the domain. [`@inglorious/capacitor`](https://www.npmjs.com/package/@inglorious/capacitor) generates all of it from `native.appLinks` in `package.json`, and `@inglorious/create-app --mobile` sets it up.

## Links to share

In a native app the pages run on a local origin nobody else can open, so a link to share has to point at the app's domain: the same one App Links open, so that it opens the app for whoever has it. `appUrl` from `@inglorious/web/app` builds it, on the page's own origin in a browser:

```javascript
import { appUrl } from "@inglorious/web/app"

api.notify("#share:share", {
  title: job.title,
  url: appUrl(`/jobs/${job.id}`, import.meta.env.VITE_APP_URL),
})
```

The Vite config of `@inglorious/create-app` sets `import.meta.env.VITE_APP_URL` from `native.appLinks.domain`.
