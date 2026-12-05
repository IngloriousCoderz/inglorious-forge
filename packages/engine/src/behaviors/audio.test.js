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
