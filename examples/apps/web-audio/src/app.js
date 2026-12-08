import { Alert } from "@inglorious/ui/alert"
import { Button } from "@inglorious/ui/button"
import { Card } from "@inglorious/ui/card"
import { Flex } from "@inglorious/ui/flex"
import { List } from "@inglorious/ui/list"
import { Slider } from "@inglorious/ui/slider"
import { Switch } from "@inglorious/ui/switch"
import { html } from "@inglorious/web"
import { when } from "@inglorious/web/directives/when"

const PERCENT = 100
const SECONDS_PER_MINUTE = 60
const PAD = 2
const SEEK_STEP = 0.1
const NO_DURATION = 0
const DOWNLOADS = [
  {
    label: "Download “Theme”",
    title: "Theme, downloaded",
    artist: "Fetched whole, played as a blob: URL",
    artwork: "/cover.png",
    url: "/tracks/theme.mp3",
  },
  {
    label: "Download a missing file",
    title: "Missing, downloaded",
    artist: "A download that fails",
    url: "/tracks/nowhere.mp3",
  },
]

export const app = {
  render(api) {
    const player = api.getEntity("player")
    const notify = (event, payload) => api.notify(`#player:${event}`, payload)

    return html`<main class="iw-theme-bootstrap iw-theme-light">
      <h1>Audio player</h1>

      ${when(!player.isSupported, () =>
        Alert.render({
          severity: "error",
          title: "This browser has no audio element",
        }),
      )}
      ${when(player.isBlocked, () =>
        Alert.render({
          severity: "warning",
          title: "The browser blocked playback",
          description:
            "Sound plays only after you interact with the page. Press Play.",
        }),
      )}
      ${when(player.error, () =>
        Alert.render({
          severity: "error",
          title: `The track could not play: ${player.error}`,
        }),
      )}
      ${Card.render({
        title: player.title ?? "Nothing loaded",
        subtitle: player.artist,
        children: html`
          ${when(
            player.artwork,
            () =>
              html`<img class="artwork" src=${player.artwork} alt="Cover" />`,
          )}
          ${Flex.render({
            direction: "column",
            gap: "md",
            children: html`
              ${Flex.render({
                align: "center",
                gap: "md",
                children: html`
                  ${Button.render({
                    color: "primary",
                    isDisabled: !player.src,
                    children: player.isPlaying ? "Pause" : "Play",
                    onClick: () =>
                      notify(
                        player.isPlaying
                          ? "audioPlayerPause"
                          : "audioPlayerPlay",
                      ),
                  })}
                  <span class="time">
                    ${formatTime(player.currentTime)} /
                    ${formatTime(player.duration)}
                  </span>
                  ${when(
                    player.isLoading,
                    () => html`<span class="hint">Buffering…</span>`,
                  )}
                `,
              })}
              ${Slider.render({
                label: "Position",
                value: player.currentTime,
                min: 0,
                max: player.duration ?? NO_DURATION,
                step: SEEK_STEP,
                isValueVisible: false,
                isDisabled: !player.duration,
                isFullWidth: true,
                onChange: (seconds) => notify("audioPlayerSeek", seconds),
              })}
              ${Slider.render({
                label: "Volume",
                value: Math.round(player.volume * PERCENT),
                min: 0,
                max: PERCENT,
                isFullWidth: true,
                onChange: (value) =>
                  notify("audioPlayerVolumeChange", value / PERCENT),
              })}
              ${Switch.render({
                label: "Loop",
                description: "Play the track again when it ends",
                isChecked: player.loop,
                onChange: (loop) => notify("audioPlayerLoopChange", loop),
              })}
            `,
          })}
        `,
      })}

      <h2>Tracks</h2>
      <p class="hint">
        When a track ends, the next one plays. Lock the phone while one plays to
        see it on the lock screen.
      </p>
      ${List.render({
        isDivided: true,
        items: player.tracks.map((track, index) => ({
          id: index,
          primary: track.title,
          secondary: track.artist,
          isSelected: index === player.index,
          onClick: () => notify("trackSelect", index),
        })),
      })}

      <h2>Add a track</h2>
      ${Flex.render({
        wrap: "wrap",
        gap: "sm",
        children: html`
          ${DOWNLOADS.map((track) =>
            Button.render({
              variant: "outline",
              isDisabled: player.downloadStatus === "loading",
              children: track.label,
              onClick: () => notify("trackDownload", track),
            }),
          )}
          ${Button.render({
            variant: "outline",
            accept: "audio/*",
            children: "Play a file from this device",
            onFileSelect: (files) =>
              [...files].forEach((file) =>
                notify("trackAdd", {
                  title: file.name,
                  artist: "From this device",
                  src: URL.createObjectURL(file),
                }),
              ),
          })}
        `,
      })}
      ${when(
        player.downloadStatus === "loading",
        () => html`<p class="hint">Downloading…</p>`,
      )}
      ${when(player.downloadError, () =>
        Alert.render({
          severity: "error",
          title: `The download failed: ${player.downloadError}`,
        }),
      )}

      <h2>State</h2>
      <pre class="state">${JSON.stringify(stateOf(player), null, PAD)}</pre>
    </main>`
  },
}

function stateOf({
  src,
  isPlaying,
  isLoading,
  isBlocked,
  currentTime,
  duration,
  volume,
  loop,
  error,
}) {
  return {
    src,
    isPlaying,
    isLoading,
    isBlocked,
    currentTime,
    duration,
    volume,
    loop,
    error,
  }
}

function formatTime(seconds) {
  if (seconds == null) return "–:––"
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE)
  const rest = Math.floor(seconds % SECONDS_PER_MINUTE)
  return `${minutes}:${String(rest).padStart(PAD, "0")}`
}
