---
title: AudioPlayer
description: Play a song, a podcast or a recording, with its progress in the store and its controls on the lock screen
---

# AudioPlayer

`@inglorious/web/device/audio-player` plays one track through the browser's `<audio>` element and keeps what it is doing in the store. The element stays outside the entity: the entity holds the source and what the element reports.

```javascript
import { createStore } from "@inglorious/store"
import { AudioPlayer } from "@inglorious/web/device/audio-player"

const store = createStore({
  types: { AudioPlayer },
  entities: {
    player: {
      type: "AudioPlayer",
      src: "https://example.com/episode.mp3",
      title: "Episode 1",
      artist: "The Podcast",
      artwork: "https://example.com/cover.png",
    },
  },
})
```

## What it keeps

- `src`: the track. A remote URL, or a file the app has, as `URL.createObjectURL(blob)` or from `downloadAudio`
- `volume` (from `0` to `1`, default `1`) and `loop` (default `false`)
- `title`, `artist`, `album` and `artwork`: what the lock screen shows
- `isPlaying`, `isLoading` (buffering), `currentTime` and `duration` (seconds, `null` until known)
- `isBlocked`: the browser refused to play because the user hasn't tapped the page yet
- `error`: `"aborted"`, `"network"`, `"decode"` or `"unsupported"`, else `null`. A URL that answers 404 is `"unsupported"` in Chrome: the browser can't tell a missing file from one it can't play
- `isSupported`: whether there is an `<audio>` element at all (not during server rendering)

`isPlaying`, `currentTime` and the rest follow the element's own events. Asking to play doesn't set `isPlaying`: the track playing does.

## Events

```javascript
api.notify("#player:audioPlayerPlay")
api.notify("#player:audioPlayerPause")
api.notify("#player:audioPlayerSeek", 90)
api.notify("#player:audioPlayerLoad", "https://example.com/episode-2.mp3")
api.notify("#player:audioPlayerVolumeChange", 0.5)
api.notify("#player:audioPlayerLoopChange", true)
```

When a track ends the player notifies `#player:audioPlayerEnded`. Add a handler to your type to answer it, for example by loading the next track:

```javascript
const types = {
  AudioPlayer: {
    ...AudioPlayer,
    audioPlayerEnded(entity, _, api) {
      api.notify(`#${entity.id}:audioPlayerLoad`, nextTrack(entity.src))
      api.notify(`#${entity.id}:audioPlayerPlay`)
    },
  },
}
```

## Downloaded files

`downloadAudio(url, init)` downloads a file whole and returns a `blob:` URL to load. Use it for a file behind a header, which the `<audio>` element can't send: `init` takes `fetch`'s options. It rejects on a status that isn't OK, so it fits a `handleRequest`:

```javascript
import { handleRequest } from "@inglorious/store/async"
import { AudioPlayer, downloadAudio } from "@inglorious/web/device/audio-player"

const types = {
  Player: {
    ...AudioPlayer,
    ...handleRequest(
      "trackDownload",
      {
        run: ({ url, token }) =>
          downloadAudio(url, { headers: { Authorization: `Bearer ${token}` } }),
        success(entity, src, api) {
          AudioPlayer.audioPlayerLoad(entity, src)
          AudioPlayer.audioPlayerPlay(entity, null, api)
        },
      },
      // `error` is the player's own
      { status: "downloadStatus", error: "downloadError" },
    ),
  },
}
```

The URL lasts as long as the page. Whoever keeps it releases it with `URL.revokeObjectURL` once it's done.

## Playing before a tap

Browsers play sound only after the user has interacted with the page. A play asked for earlier sets `isBlocked`, so the page can offer a button instead of staying silent:

```javascript
entity.isBlocked
  ? html`<button @click=${() => api.notify("#player:audioPlayerPlay")}>
      Tap to play
    </button>`
  : nothing
```

## Lock screen

When a track with a `title` plays, the phone's lock screen and the system's media controls show it, through the [Media Session API](https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API). They show its progress too, and their play, pause and seek buttons send the same events as the page. With several players, the controls belong to the one that played last, and they clear when that player is destroyed.

## Example

The [web-audio](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/examples/apps/web-audio) example app plays tracks from a URL, a download, a file made in the page and a file picked from the device, with every feature above.

## Learn more

- [Device overview](./device.md)
- [Inglorious Web overview](./overview.md)
