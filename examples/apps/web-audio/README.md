# web-audio

A demo app for the `AudioPlayer` type from `@inglorious/web`.

It plays tracks from a URL, from a file downloaded with `fetch`, from a file made in the page and from a file you pick, all through one `AudioPlayer` entity. Try:

- **Blocked playback**: the app asks to play as soon as it loads. The browser refuses until you interact with the page, and the player sets `isBlocked`.
- **Play, pause, seek, volume and loop**: the controls send events, and the state below follows what the `<audio>` element reports.
- **The end of a track**: the next one plays, from the type's own `audioPlayerEnded` handler. The chime is four seconds long.
- **Errors**: "Missing" points to a file that isn't there and sets `error`. A failed download is the app's own state.
- **The lock screen**: on a phone, lock it while "Theme" plays. The lock screen shows the cover, the progress and controls that work.

Quick start:

```sh
pnpm install
pnpm dev
```

`pnpm dev` listens on the network, so you can open the app from a phone on the same Wi-Fi.
