/**
 * @typedef {import("../../../types/device/audio-player.js").AudioPlayerEntity} AudioPlayerEntity
 * @typedef {import("../../../types/device/audio-player.js").AudioPlayerError} AudioPlayerError
 */

const DEFAULT_VOLUME = 1
const START = 0
const MEDIA_ERRORS = {
  1: "aborted",
  2: "network",
  3: "decode",
  4: "unsupported",
}
const SESSION_ACTIONS = ["play", "pause", "seekto"]

const players = new Map()
let sessionOwner = null

export function create(entity, _, api) {
  entity.src ??= null
  entity.volume ??= DEFAULT_VOLUME
  entity.loop ??= false
  entity.isSupported = isSupported()
  entity.isPlaying = false
  entity.isLoading = false
  entity.isBlocked = false
  entity.currentTime = START
  entity.duration = null
  entity.error = null

  if (!entity.isSupported) return

  const { id } = entity
  const audio = new Audio()
  audio.preload = "metadata"
  audio.volume = entity.volume
  audio.loop = entity.loop

  const notify = (change) => api.notify(`#${id}:audioPlayerChange`, change)
  const listeners = {
    play: () => {
      notify({ isPlaying: true, isBlocked: false })
      claimMediaSession(id, api)
      updateMediaSession(id, audio)
    },
    pause: () => {
      notify({ isPlaying: false })
      updateMediaSession(id, audio)
    },
    waiting: () => notify({ isLoading: true }),
    playing: () => notify({ isLoading: false }),
    timeupdate: () => notify({ currentTime: audio.currentTime }),
    durationchange: () => {
      notify({ duration: toDuration(audio.duration) })
      updateMediaSession(id, audio)
    },
    seeked: () => updateMediaSession(id, audio),
    ratechange: () => updateMediaSession(id, audio),
    ended: () => api.notify(`#${id}:audioPlayerEnded`),
    error: () =>
      notify({
        error: MEDIA_ERRORS[audio.error?.code] ?? "unsupported",
        isLoading: false,
        isPlaying: false,
      }),
  }

  for (const [name, listener] of Object.entries(listeners)) {
    audio.addEventListener(name, listener)
  }

  players.set(id, { audio, listeners })

  if (entity.src) audio.src = entity.src
}

export function destroy(entity) {
  const player = players.get(entity.id)
  if (!player) return

  const { audio, listeners } = player
  for (const [name, listener] of Object.entries(listeners)) {
    audio.removeEventListener(name, listener)
  }
  audio.pause()
  audio.removeAttribute("src")
  audio.load()
  players.delete(entity.id)
  releaseMediaSession(entity.id)
}

export function audioPlayerChange(entity, change) {
  Object.assign(entity, change)
}

export function audioPlayerLoad(entity, src) {
  entity.src = src
  entity.currentTime = START
  entity.duration = null
  entity.error = null
  entity.isPlaying = false

  const audio = players.get(entity.id)?.audio
  if (audio) audio.src = src
}

export function audioPlayerPlay(entity, _, api) {
  const audio = players.get(entity.id)?.audio
  if (!audio || !entity.src) return

  const { id } = entity
  entity.error = null
  setMediaMetadata(entity)

  audio.play()?.catch((error) => {
    if (error?.name === "NotAllowedError") {
      api.notify(`#${id}:audioPlayerChange`, {
        isBlocked: true,
        isPlaying: false,
      })
    }
  })
}

export function audioPlayerPause(entity) {
  players.get(entity.id)?.audio.pause()
}

export function audioPlayerSeek(entity, seconds) {
  const audio = players.get(entity.id)?.audio
  if (!audio) return

  audio.currentTime = seconds
  entity.currentTime = seconds
}

export function audioPlayerVolumeChange(entity, volume) {
  entity.volume = volume

  const audio = players.get(entity.id)?.audio
  if (audio) audio.volume = volume
}

export function audioPlayerLoopChange(entity, loop) {
  entity.loop = loop

  const audio = players.get(entity.id)?.audio
  if (audio) audio.loop = loop
}

function claimMediaSession(id, api) {
  const session = getMediaSession()
  if (!session) return

  sessionOwner = id

  const handlers = {
    play: () => api.notify(`#${id}:audioPlayerPlay`),
    pause: () => api.notify(`#${id}:audioPlayerPause`),
    seekto: ({ seekTime }) => api.notify(`#${id}:audioPlayerSeek`, seekTime),
  }

  for (const action of SESSION_ACTIONS) {
    try {
      session.setActionHandler(action, handlers[action])
    } catch {
      // the browser doesn't offer this action
    }
  }
}

function updateMediaSession(id, audio) {
  const session = getMediaSession()
  if (!session || sessionOwner !== id) return

  session.playbackState = audio.paused ? "paused" : "playing"

  const duration = toDuration(audio.duration)
  if (!duration || !session.setPositionState) return

  try {
    session.setPositionState({
      duration,
      playbackRate: audio.playbackRate,
      position: Math.min(audio.currentTime, duration),
    })
  } catch {
    // a position the browser refuses is left out
  }
}

function releaseMediaSession(id) {
  const session = getMediaSession()
  if (!session || sessionOwner !== id) return

  sessionOwner = null
  session.metadata = null
  session.playbackState = "none"
  session.setPositionState?.()

  for (const action of SESSION_ACTIONS) {
    try {
      session.setActionHandler(action, null)
    } catch {
      // the browser doesn't offer this action
    }
  }
}

function setMediaMetadata({ title, artist, album, artwork }) {
  const session = getMediaSession()
  if (!session || !title || typeof MediaMetadata === "undefined") return

  session.metadata = new MediaMetadata({
    title,
    artist,
    album,
    artwork: artwork ? [{ src: artwork }] : [],
  })
}

function getMediaSession() {
  return globalThis.navigator?.mediaSession ?? null
}

function toDuration(duration) {
  return Number.isFinite(duration) ? duration : null
}

function isSupported() {
  return typeof Audio !== "undefined"
}
