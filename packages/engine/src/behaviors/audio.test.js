import { expect, test, vi } from "vitest"

import { audio, playSound, stopSound } from "./audio.js"

function stubbedWindow() {
  const listeners = {}

  const context = {
    resume: vi.fn(),
    decodeAudioData: vi.fn(),
    createBufferSource: vi.fn(() => ({ start: vi.fn(), stop: vi.fn() })),
    destination: {},
  }

  return {
    listeners,
    window: {
      AudioContext: function AudioContext() {
        return context
      },
      addEventListener: (name, handler) => (listeners[name] = handler),
      removeEventListener: (name, handler) => {
        if (listeners[name] === handler) delete listeners[name]
      },
    },
  }
}

test("it should let go of the window when the entity is destroyed", () => {
  const { listeners, window } = stubbedWindow()
  vi.stubGlobal("window", window)

  const type = audio()

  type.create()
  expect(Object.keys(listeners)).toEqual(["pointerdown", "keydown"])

  type.destroy()

  expect(Object.keys(listeners)).toEqual([])

  vi.unstubAllGlobals()
})

test("it should let go of the window when the game stops", () => {
  const { listeners, window } = stubbedWindow()
  vi.stubGlobal("window", window)

  const type = audio()

  type.create()
  type.stop()

  expect(Object.keys(listeners)).toEqual([])

  vi.unstubAllGlobals()
})

test("it should let go of the window on whichever comes first", () => {
  const { listeners, window } = stubbedWindow()
  vi.stubGlobal("window", window)

  const type = audio()

  type.create()
  type.destroy()
  type.stop()

  expect(Object.keys(listeners)).toEqual([])

  vi.unstubAllGlobals()
})

/** A context that has been let play, as after the user's first gesture. */
function playingContext() {
  const context = {
    state: "running",
    suspend: vi.fn(() => (context.state = "suspended")),
    resume: vi.fn(() => (context.state = "running")),
    createBufferSource: vi.fn(() => ({
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    })),
    createGain: vi.fn(() => ({ gain: {}, connect: vi.fn() })),
    destination: {},
  }
  vi.stubGlobal("window", {
    AudioContext: function AudioContext() {
      return context
    },
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
  return context
}

test("a hidden page should go quiet, and its sound come back with it", () => {
  const context = playingContext()
  const type = audio()
  type.create()
  // the user's first gesture makes the context and lets it play
  window.addEventListener.mock.calls.find(([name]) => name === "keydown")[1]()
  context.resume.mockClear()

  type.visibilityChange({}, "hidden")
  expect(context.suspend).toHaveBeenCalled()

  type.visibilityChange({}, "visible")
  expect(context.resume).toHaveBeenCalled()

  vi.unstubAllGlobals()
})

test("a page shown again should not wake a context still waiting for a gesture", () => {
  const context = playingContext()
  const type = audio()
  type.create()
  window.addEventListener.mock.calls.find(([name]) => name === "keydown")[1]()
  context.state = "suspended" // the browser refused: no gesture yet
  context.resume.mockClear()

  type.visibilityChange({}, "hidden")
  type.visibilityChange({}, "visible")

  expect(context.suspend).not.toHaveBeenCalled()
  expect(context.resume).not.toHaveBeenCalled()

  vi.unstubAllGlobals()
})

test("playSound should play a loaded sound of the entity, and stopSound stop it", async () => {
  const context = playingContext()
  context.decodeAudioData = vi.fn(() => Promise.resolve({}))
  vi.stubGlobal("fetch", () =>
    Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve() }),
  )
  const entity = {
    id: "audio",
    sounds: { bounce: { url: "/bounce.ogg", volume: 0.5 } },
  }
  const type = audio()
  type.create(entity)
  await type.init(entity)

  playSound(entity, "bounce")
  const source = context.createBufferSource.mock.results[0].value
  expect(source.start).toHaveBeenCalled()

  stopSound(entity, "bounce")
  expect(source.stop).toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("playSound should do nothing for a sound that never loaded, or a destroyed entity", () => {
  const context = playingContext()
  const entity = { id: "audio", sounds: {} }
  const type = audio()
  type.create(entity)

  playSound(entity, "missing")
  type.destroy(entity)
  playSound(entity, "missing")

  expect(context.createBufferSource).not.toHaveBeenCalled()
  vi.unstubAllGlobals()
})

function loadedContext(state = "running") {
  const context = playingContext()
  context.state = state
  context.createGain = vi.fn(() => ({ gain: { value: 1 }, connect: vi.fn() }))
  context.createMediaElementSource = vi.fn(() => ({ connect: vi.fn() }))
  context.decodeAudioData = vi.fn(() => Promise.resolve({}))
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve() }),
    ),
  )
  vi.stubGlobal(
    "Audio",
    class {
      constructor() {
        this.paused = true
        this.currentTime = 0
        this.play = vi.fn(() => {
          this.paused = false
          return Promise.resolve()
        })
        this.pause = vi.fn(() => (this.paused = true))
        this.addEventListener = vi.fn()
      }
    },
  )
  return context
}

function firstGesture() {
  window.addEventListener.mock.calls.find(([name]) => name === "keydown")[1]()
}

const SOUNDS = {
  bounce: { url: "/bounce.ogg" },
  music: { url: "/music.ogg", loop: true },
}

async function audioEntity(sounds = SOUNDS, extra = {}) {
  const entity = { id: "audio", sounds, ...extra }
  const type = audio()
  type.create(entity)
  await type.init(entity)
  return { entity, type }
}

function sources(context) {
  return context.createBufferSource.mock.results.map(({ value }) => value)
}

test("the entity's volume and muted should set how loud every sound is", async () => {
  const context = loadedContext()
  const { entity, type } = await audioEntity(SOUNDS, { volume: 0.5 })
  playSound(entity, "bounce")
  const master = context.createGain.mock.results[0].value

  expect(master.gain.value).toBe(0.5)

  type.audioMutedChange(entity, true)
  expect(master.gain.value).toBe(0)
  expect(entity.muted).toBe(true)

  type.audioVolumeChange(entity, 0.2)
  expect(master.gain.value).toBe(0)

  type.audioMutedChange(entity, false)
  expect(master.gain.value).toBe(0.2)
  expect(entity.volume).toBe(0.2)

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a one-shot played again should not cut the copy still playing", async () => {
  const context = loadedContext()
  const { entity, type } = await audioEntity()

  playSound(entity, "bounce")
  playSound(entity, "bounce")
  const [first, second] = sources(context)

  expect(first.start).toHaveBeenCalled()
  expect(second.start).toHaveBeenCalled()
  expect(first.stop).not.toHaveBeenCalled()

  stopSound(entity, "bounce")
  expect(first.stop).toHaveBeenCalled()
  expect(second.stop).toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a looping sound played again should start over", async () => {
  const context = loadedContext()
  const { entity, type } = await audioEntity()

  playSound(entity, "music")
  playSound(entity, "music")
  const [first, second] = sources(context)

  expect(first.stop).toHaveBeenCalled()
  expect(second.stop).not.toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a sound that ended should be let go", async () => {
  const context = loadedContext()
  const { entity, type } = await audioEntity()

  playSound(entity, "bounce")
  const [source] = sources(context)
  source.onended()
  stopSound(entity, "bounce")

  expect(source.stop).not.toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a one-shot asked for before the first gesture should be dropped, music kept", async () => {
  const context = loadedContext("suspended")
  const { entity, type } = await audioEntity()

  playSound(entity, "bounce")
  expect(context.createBufferSource).not.toHaveBeenCalled()

  playSound(entity, "music")
  expect(sources(context)[0].start).toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a streamed sound should play from an audio element, without being downloaded first", async () => {
  const context = loadedContext()
  const sounds = {
    music: { url: "/music.mp3", loop: true, volume: 0.25, stream: true },
  }
  const { entity, type } = await audioEntity(sounds)
  const element = context.createMediaElementSource.mock.calls[0][0]

  expect(fetch).not.toHaveBeenCalled()
  expect(element.src).toBe("/music.mp3")

  playSound(entity, "music")
  expect(element.play).toHaveBeenCalled()
  expect(element.loop).toBe(true)
  expect(context.createGain.mock.results[1].value.gain.value).toBe(0.25)

  element.currentTime = 30
  stopSound(entity, "music")
  expect(element.pause).toHaveBeenCalled()
  expect(element.currentTime).toBe(0)

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("streamed music asked for before the first gesture should start with it", async () => {
  const context = loadedContext("suspended")
  const sounds = {
    music: { url: "/music.mp3", loop: true, stream: true },
    jingle: { url: "/jingle.mp3", stream: true },
  }
  const { entity, type } = await audioEntity(sounds)
  const [music, jingle] = context.createMediaElementSource.mock.calls.map(
    ([element]) => element,
  )

  playSound(entity, "music")
  playSound(entity, "jingle")
  expect(music.play).not.toHaveBeenCalled()

  context.state = "running"
  firstGesture()

  expect(music.play).toHaveBeenCalled()
  expect(jingle.play).not.toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("streamed music should pause while the page is hidden", async () => {
  const context = loadedContext()
  const sounds = { music: { url: "/music.mp3", loop: true, stream: true } }
  const { entity, type } = await audioEntity(sounds)
  const element = context.createMediaElementSource.mock.calls[0][0]

  playSound(entity, "music")
  type.visibilityChange(entity, "hidden")
  expect(element.pause).toHaveBeenCalled()

  element.play.mockClear()
  type.visibilityChange(entity, "visible")
  expect(element.play).toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("each Audio entity should play its own sounds, even with the same names", async () => {
  const context = loadedContext()
  context.decodeAudioData = vi.fn((data) => Promise.resolve({ data }))
  fetch.mockImplementation((url) =>
    Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(url) }),
  )
  const type = audio()
  const ui = { id: "ui", sounds: { hit: { url: "/click.ogg" } } }
  const world = { id: "world", sounds: { hit: { url: "/boom.ogg" } } }
  type.create(ui)
  type.create(world)
  await type.init(ui)
  await type.init(world)

  playSound(ui, "hit")
  playSound(world, "hit")
  const [click, boom] = sources(context)

  expect(click.buffer).toEqual({ data: "/click.ogg" })
  expect(boom.buffer).toEqual({ data: "/boom.ogg" })

  type.destroy(ui)
  expect(click.stop).toHaveBeenCalled()
  expect(boom.stop).not.toHaveBeenCalled()
  expect(window.removeEventListener).not.toHaveBeenCalled()

  type.destroy(world)
  expect(window.removeEventListener).toHaveBeenCalled()
  vi.unstubAllGlobals()
})

test("each Audio entity should have its own volume", async () => {
  const context = loadedContext()
  const type = audio()
  const music = { id: "music", sounds: SOUNDS, volume: 0.3 }
  const effects = { id: "effects", sounds: SOUNDS, muted: true }
  type.create(music)
  type.create(effects)
  await type.init(music)
  await type.init(effects)

  playSound(music, "bounce")
  playSound(effects, "bounce")
  const [musicMaster, , effectsMaster] = context.createGain.mock.results.map(
    ({ value }) => value,
  )

  expect(musicMaster.gain.value).toBe(0.3)
  expect(effectsMaster.gain.value).toBe(0)

  type.destroy(music)
  type.destroy(effects)
  vi.unstubAllGlobals()
})

test("an Audio entity added while the game runs should load its sounds on create", async () => {
  const context = loadedContext()
  const type = audio()
  const entity = { id: "late", sounds: { bounce: { url: "/bounce.ogg" } } }

  type.create(entity)
  await vi.waitFor(() => expect(context.decodeAudioData).toHaveBeenCalled())
  await type.init(entity)
  playSound(entity, "bounce")

  expect(fetch).toHaveBeenCalledTimes(1)
  expect(sources(context)[0].start).toHaveBeenCalled()

  type.destroy(entity)
  vi.unstubAllGlobals()
})

test("a hidden page should pause the streamed music of every Audio entity", async () => {
  const context = loadedContext()
  const type = audio()
  const sounds = { music: { url: "/music.mp3", loop: true, stream: true } }
  const first = { id: "first", sounds }
  const second = { id: "second", sounds }
  type.create(first)
  type.create(second)
  await type.init(first)
  await type.init(second)
  const [one, two] = context.createMediaElementSource.mock.calls.map(
    ([element]) => element,
  )

  playSound(first, "music")
  playSound(second, "music")
  type.visibilityChange(first, "hidden")
  type.visibilityChange(second, "hidden")

  expect(one.pause).toHaveBeenCalled()
  expect(two.pause).toHaveBeenCalled()

  type.visibilityChange(first, "visible")
  type.visibilityChange(second, "visible")

  expect(one.play).toHaveBeenCalledTimes(2)
  expect(two.play).toHaveBeenCalledTimes(2)

  type.destroy(first)
  type.destroy(second)
  vi.unstubAllGlobals()
})
