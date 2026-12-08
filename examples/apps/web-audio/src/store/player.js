import { handleRequest } from "@inglorious/store/async"
import { AudioPlayer, downloadAudio } from "@inglorious/web/device/audio-player"

const NONE = -1
const NEXT = 1

export const Player = {
  ...AudioPlayer,

  create(entity, payload, api) {
    AudioPlayer.create(entity, payload, api)
    entity.tracks ??= []
    entity.index ??= NONE
    entity.downloadStatus = "idle"
    entity.downloadError = null
  },

  trackAdd(entity, track) {
    entity.tracks.push(track)
  },

  trackSelect(entity, index, api) {
    const track = entity.tracks[index]
    if (!track) return

    entity.index = index
    entity.title = track.title
    entity.artist = track.artist
    entity.artwork = track.artwork
    AudioPlayer.audioPlayerLoad(entity, track.src)
    AudioPlayer.audioPlayerPlay(entity, null, api)
  },

  // `error` is the player's own, so the request keeps its state in fields of its own.
  ...handleRequest(
    "trackDownload",
    {
      async run({ url, title, artist, artwork }) {
        return { title, artist, artwork, src: await downloadAudio(url) }
      },

      success(entity, track) {
        entity.tracks.push(track)
      },
    },
    { status: "downloadStatus", error: "downloadError" },
  ),

  audioPlayerEnded(entity, _, api) {
    if (entity.loop) return
    Player.trackSelect(entity, entity.index + NEXT, api)
  },
}
