import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { AudioPlayer } from "."

const URL = "https://example.com/song.mp3"

describe("audio player", () => {
  let api
  let entity
  let audio
  let session

  beforeEach(() => {
    api = { notify: vi.fn() }
    entity = { id: "player", type: "AudioPlayer", src: URL }
    session = {
      setActionHandler: vi.fn(),
      setPositionState: vi.fn(),
      metadata: null,
      playbackState: "none",
    }

    vi.stubGlobal(
      "Audio",
      class extends EventTarget {
        constructor() {
          super()
          audio = this
          this.currentTime = 0
          this.duration = NaN
          this.paused = true
          this.playbackRate = 1
          this.error = null
          this.play = vi.fn(async () => {})
          this.pause = vi.fn()
          this.load = vi.fn()
          this.removeAttribute = vi.fn()
        }
      },
    )
    vi.stubGlobal(
      "MediaMetadata",
      class {
        constructor(init) {
          Object.assign(this, init)
        }
      },
    )
    vi.stubGlobal("navigator", { mediaSession: session })
  })

  afterEach(() => {
    AudioPlayer.destroy(entity)
    vi.unstubAllGlobals()
  })

  it("starts paused with its source loaded", () => {
    AudioPlayer.create(entity, undefined, api)

    expect(entity).toEqual({
      id: "player",
      type: "AudioPlayer",
      src: URL,
      volume: 1,
      loop: false,
      isSupported: true,
      isPlaying: false,
      isLoading: false,
      isBlocked: false,
      currentTime: 0,
      duration: null,
      error: null,
    })
    expect(audio.src).toBe(URL)
    expect(audio.preload).toBe("metadata")
  })

  it("is unsupported where there is no Audio", () => {
    vi.stubGlobal("Audio", undefined)

    AudioPlayer.create(entity, undefined, api)
    AudioPlayer.audioPlayerPlay(entity, undefined, api)

    expect(entity.isSupported).toBe(false)
  })

  it("follows what the element does, not what it was told", () => {
    AudioPlayer.create(entity, undefined, api)
    AudioPlayer.audioPlayerPlay(entity, undefined, api)

    expect(audio.play).toHaveBeenCalled()
    expect(api.notify).not.toHaveBeenCalled()

    audio.dispatchEvent(new Event("play"))
    audio.duration = 180
    audio.dispatchEvent(new Event("durationchange"))
    audio.currentTime = 12
    audio.dispatchEvent(new Event("timeupdate"))
    audio.dispatchEvent(new Event("pause"))

    expect(api.notify.mock.calls).toEqual([
      ["#player:audioPlayerChange", { isPlaying: true, isBlocked: false }],
      ["#player:audioPlayerChange", { duration: 180 }],
      ["#player:audioPlayerChange", { currentTime: 12 }],
      ["#player:audioPlayerChange", { isPlaying: false }],
    ])
  })

  it("applies the changes it is notified", () => {
    AudioPlayer.create(entity, undefined, api)

    AudioPlayer.audioPlayerChange(entity, { isPlaying: true, currentTime: 3 })

    expect(entity.isPlaying).toBe(true)
    expect(entity.currentTime).toBe(3)
  })

  it("says when the browser blocks playback before a tap", async () => {
    AudioPlayer.create(entity, undefined, api)
    audio.play.mockRejectedValue(
      Object.assign(new Error("no"), { name: "NotAllowedError" }),
    )

    AudioPlayer.audioPlayerPlay(entity, undefined, api)
    await vi.waitFor(() => expect(api.notify).toHaveBeenCalled())

    expect(api.notify).toHaveBeenCalledWith("#player:audioPlayerChange", {
      isBlocked: true,
      isPlaying: false,
    })
  })

  it("ignores a play interrupted by a pause", async () => {
    AudioPlayer.create(entity, undefined, api)
    audio.play.mockRejectedValue(
      Object.assign(new Error("no"), { name: "AbortError" }),
    )

    AudioPlayer.audioPlayerPlay(entity, undefined, api)
    await Promise.resolve()
    await Promise.resolve()

    expect(api.notify).not.toHaveBeenCalled()
  })

  it("plays nothing without a source", () => {
    entity.src = undefined
    AudioPlayer.create(entity, undefined, api)

    AudioPlayer.audioPlayerPlay(entity, undefined, api)

    expect(audio.play).not.toHaveBeenCalled()
  })

  it("tells when the track ends", () => {
    AudioPlayer.create(entity, undefined, api)

    audio.dispatchEvent(new Event("ended"))

    expect(api.notify).toHaveBeenCalledWith("#player:audioPlayerEnded")
  })

  it("reports what went wrong with the media", () => {
    AudioPlayer.create(entity, undefined, api)

    audio.error = { code: 2 }
    audio.dispatchEvent(new Event("error"))

    expect(api.notify).toHaveBeenCalledWith("#player:audioPlayerChange", {
      error: "network",
      isLoading: false,
      isPlaying: false,
    })
  })

  it("tracks buffering", () => {
    AudioPlayer.create(entity, undefined, api)

    audio.dispatchEvent(new Event("waiting"))
    audio.dispatchEvent(new Event("playing"))

    expect(api.notify.mock.calls).toEqual([
      ["#player:audioPlayerChange", { isLoading: true }],
      ["#player:audioPlayerChange", { isLoading: false }],
    ])
  })

  it("loads another source from the start", () => {
    AudioPlayer.create(entity, undefined, api)
    entity.currentTime = 40
    entity.duration = 180
    entity.error = "network"

    AudioPlayer.audioPlayerLoad(entity, "blob:local")

    expect(audio.src).toBe("blob:local")
    expect(entity).toMatchObject({
      src: "blob:local",
      currentTime: 0,
      duration: null,
      error: null,
    })
  })

  it("pauses, seeks, and changes volume and loop", () => {
    AudioPlayer.create(entity, undefined, api)

    AudioPlayer.audioPlayerPause(entity)
    AudioPlayer.audioPlayerSeek(entity, 30)
    AudioPlayer.audioPlayerVolumeChange(entity, 0.5)
    AudioPlayer.audioPlayerLoopChange(entity, true)

    expect(audio.pause).toHaveBeenCalled()
    expect(audio.currentTime).toBe(30)
    expect(audio.volume).toBe(0.5)
    expect(audio.loop).toBe(true)
    expect(entity).toMatchObject({ currentTime: 30, volume: 0.5, loop: true })
  })

  it("shows the track on the lock screen and answers its controls", () => {
    entity.title = "Song"
    entity.artist = "Band"
    entity.artwork = "https://example.com/cover.png"
    AudioPlayer.create(entity, undefined, api)

    AudioPlayer.audioPlayerPlay(entity, undefined, api)
    audio.dispatchEvent(new Event("play"))

    expect(session.metadata).toMatchObject({
      title: "Song",
      artist: "Band",
      artwork: [{ src: "https://example.com/cover.png" }],
    })

    const handlers = Object.fromEntries(session.setActionHandler.mock.calls)
    handlers.pause()
    handlers.seekto({ seekTime: 50 })

    expect(api.notify).toHaveBeenCalledWith("#player:audioPlayerPause")
    expect(api.notify).toHaveBeenCalledWith("#player:audioPlayerSeek", 50)
  })

  it("keeps the lock screen's progress and state in step", () => {
    AudioPlayer.create(entity, undefined, api)

    audio.duration = 180
    audio.dispatchEvent(new Event("durationchange"))
    expect(session.setPositionState).not.toHaveBeenCalled()

    audio.paused = false
    audio.currentTime = 10
    audio.dispatchEvent(new Event("play"))
    expect(session.playbackState).toBe("playing")
    expect(session.setPositionState).toHaveBeenLastCalledWith({
      duration: 180,
      playbackRate: 1,
      position: 10,
    })

    audio.currentTime = 90
    audio.dispatchEvent(new Event("seeked"))
    expect(session.setPositionState).toHaveBeenLastCalledWith({
      duration: 180,
      playbackRate: 1,
      position: 90,
    })

    audio.paused = true
    audio.dispatchEvent(new Event("pause"))
    expect(session.playbackState).toBe("paused")
  })

  it("leaves the lock screen to the player that played last", () => {
    const other = { id: "other", type: "AudioPlayer", src: URL }
    AudioPlayer.create(entity, undefined, api)
    const first = audio
    AudioPlayer.create(other, undefined, api)
    const second = audio

    first.dispatchEvent(new Event("play"))
    second.duration = 60
    second.paused = false
    second.dispatchEvent(new Event("play"))
    session.setPositionState.mockClear()

    first.duration = 180
    first.dispatchEvent(new Event("durationchange"))

    expect(session.setPositionState).not.toHaveBeenCalled()
    AudioPlayer.destroy(other)
  })

  it("clears the lock screen when its player is destroyed", () => {
    entity.title = "Song"
    AudioPlayer.create(entity, undefined, api)
    AudioPlayer.audioPlayerPlay(entity, undefined, api)
    audio.dispatchEvent(new Event("play"))

    AudioPlayer.destroy(entity)

    expect(session.metadata).toBeNull()
    expect(session.playbackState).toBe("none")
    expect(session.setPositionState).toHaveBeenLastCalledWith()
    expect(session.setActionHandler).toHaveBeenCalledWith("play", null)
  })

  it("releases the element when destroyed", () => {
    AudioPlayer.create(entity, undefined, api)
    const created = audio

    AudioPlayer.destroy(entity)
    created.dispatchEvent(new Event("play"))

    expect(created.pause).toHaveBeenCalled()
    expect(created.removeAttribute).toHaveBeenCalledWith("src")
    expect(created.load).toHaveBeenCalled()
    expect(api.notify).not.toHaveBeenCalled()
  })
})
