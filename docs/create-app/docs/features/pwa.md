---
title: PWA
description: An installable app that keeps itself up to date
---

# PWA

| Question            | Flag                 |
| ------------------- | -------------------- |
| Enable PWA support? | `--pwa` / `--no-pwa` |

`--pwa` makes the web app installable, with [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/): a manifest, icons made from `public/logo` by `@vite-pwa/assets-generator`, and a service worker that caches the app for offline starts.

Installed apps stay on the latest version: when a new deployment is found, the [`PwaUpdate`](https://inglorious.dev/web/featured/pwa-updates) type from `@inglorious/web/app/pwa` switches to it at launch and on each trip to or from the background. When one lands while someone is using the app, a bar at the bottom offers **Update now**: it is in `src/common/update-bar`, a `Snackbar` with `--ui`. With `--analytics` and `--push` it takes turns with their prompts, after the consent and before the push notifications.

Since the app opens without a connection, a bar in `src/common/offline-bar` says when there is none, ahead of the others. It reads the `networkStatus` entity, and apps with `--mobile` have it too.

Inside the native apps the service worker stays off, since they update through the stores and [live updates](../mobile/updates.md). The same bar offers a live update that is ready.

`--push` turns PWA support on, and can't be combined with `--no-pwa`.
