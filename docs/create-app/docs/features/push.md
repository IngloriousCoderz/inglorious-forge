---
title: Push Notifications
description: Push on the web and in the native apps, sent from Supabase
---

# Push Notifications

| Question                | Flag                   |
| ----------------------- | ---------------------- |
| Add push notifications? | `--push` / `--no-push` |

`--push` delivers pushes to the PWA and, with `--mobile`, to the native apps, through Firebase Cloud Messaging. Supabase keeps each device's token and sends: inserting a row in `notifications` is what sends a push.

```sql
insert into public.notifications (user_id, title, body, url)
values ('<user id>', 'Hello', 'You have a new message', '/');
```

It generates a Supabase migration, the `push-notify` Edge Function, a service worker for web pushes and a permission prompt. Push turns on [PWA](./pwa.md) support, since web pushes need its service worker, and with `--mobile` it also brings [live and mandatory native updates](../mobile/updates.md).

The permission prompt appears once someone is signed in, since a token belongs to a user: use it with [`--auth`](./auth.md). With `--ui`, it is Inglorious UI's `PromptBar`. Declining is remembered on the `pushPrompt` entity. To sign out, call `signOut` from `src/api/push`, which deletes the device's token first.

## Choosing what arrives

With `--ui`, [`--auth`](./auth.md) and `--routing`, people choose which pushes reach them on their [Preferences](./auth.md#the-profile) page, in Inglorious UI's `NotificationPreferences`: a row for each kind, and one for all of them. The app starts with one kind, `message`. To add another:

1. Add its id to `NOTIFICATION_KINDS` in `src/common/notification-kinds`, with its label there or, with `--i18n`, under `preferences.kinds` in every locale.
2. Give the id as the row's `kind`:

```sql
insert into public.notifications (user_id, kind, title, body, url)
values ('<user id>', 'message', 'Hello', 'You have a new message', '/');
```

The database needs no migration. It keeps what each person turned off in `profiles.muted_push`, so a new kind starts on, and sends nothing to who turned that kind off. A row without a `kind` is stopped only by turning all of them off.

Email isn't a column of the table, since the app sends no notification by email. Should yours, add a channel to the table and a list of what is off beside `muted_push`.

## Setup

With a Firebase project as in [Analytics](./analytics.md) and the [Supabase CLI](https://supabase.com/docs/guides/cli):

1. `VITE_FIREBASE_VAPID_KEY` is the public half of a Web Push key pair, from **Project settings → Cloud Messaging → Web configuration**.
2. In the Firebase console, go to **Project settings → Service accounts → Generate new private key**. The file is a real secret: never commit it.
3. In the Google Cloud console, give that service account the **Firebase Cloud Messaging API Admin** role. The similarly named Firebase Cloud Messaging Admin cannot send.
4. `supabase start` to try it locally, with the file's JSON on one line as `FCM_SERVICE_ACCOUNT` in `supabase/functions/.env`, copied from the `.env.example` beside it.

To deploy:

```bash
supabase link --project-ref <your project ref>
supabase db push
pnpm secrets:push
supabase functions deploy push-notify
pnpm vault:push
```

`pnpm secrets:push` sets the secrets in `supabase/functions/.env`, such as `FCM_SERVICE_ACCOUNT`, on the hosted project and checks that each arrived as it is locally; `pnpm secrets:push FCM_SERVICE_ACCOUNT` sets just that one. `pnpm vault:push` tells the database how to reach the function, storing the project's `service_role` key in Vault. Both come from [`@inglorious/supabase`](https://www.npmjs.com/package/@inglorious/supabase).

A browser's service worker only exists in a build, so try web pushes with `pnpm build && pnpm preview`. The API behind it is [`createPushPrompt`](https://inglorious.dev/web/featured/push).
