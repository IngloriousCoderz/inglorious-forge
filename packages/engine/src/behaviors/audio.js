const DEFAULT_VOLUME = 1

// What each Audio entity plays with, by id. Decoded buffers, sources and the
// AudioContext cannot live in the state: the store copies entities, and these
// objects cannot be cloned (https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm).
const players = new Map()

/**
 * What `playSound` and `stopSound` go through, so the test harness can listen
 * to the sounds a game plays without a browser (`createGame`'s `playedSounds`).
 */
export const speaker = {
  play(entity, name) {
    players.get(entity.id)?.play(entity, name)
  },

  stop(entity, name) {
    players.get(entity.id)?.stop(name)
  },
}

/**
 * Plays one of the Audio entity's sounds, by name. Call it from the Audio
 * type's own handlers, answering what happened in the game:
 * `Audio: { ballBounce(entity) { playSound(entity, "bounce") } }`.
 *
 * There is no `soundPlay` event on purpose: an event names what happened
 * (`ballBounce`), and each entity decides what that means to it. A
 * `soundPlay` would be a command dressed as an event, the sender deciding the
 * effect, which nobody but the Audio entity could ever answer.
 *
 * @param {Object} entity - The Audio entity, as its handler was given it.
 * @param {string} name - A key of its `sounds`.
 */
export function playSound(entity, name) {
  speaker.play(entity, name)
}

/**
 * Stops one of the Audio entity's sounds, by name (a looping one: music).
 *
 * @param {Object} entity - The Audio entity, as its handler was given it.
 * @param {string} name - A key of its `sounds`.
 */
export function stopSound(entity, name) {
  speaker.stop(entity, name)
}

/**
 * The behaviour of an Audio entity: loads its `sounds`, plays them through
 * `playSound` and `stopSound`, and goes quiet while the page is hidden.
 */
export function audio() {
  const audioBufferCache = new Map()
  const activeSources = new Map()

  // The context is made when something first asks for sound rather than when this is
  // called, because the engine's own default configuration builds every behaviour as it is
  // imported -- and a module that reaches for `window` on the way in cannot be imported
  // where there is no window, which is anywhere a test runs.
  let audioContext
  // Whether the sound was quieted because the page was hidden, to bring it back.
  let hushed = false

  function context() {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)()

    return audioContext
  }

  function resume() {
    window.removeEventListener("pointerdown", resume)
    window.removeEventListener("keydown", resume)
    context().resume()
  }

  function release() {
    window.removeEventListener("pointerdown", resume)
    window.removeEventListener("keydown", resume)

    for (const source of activeSources.values()) {
      source.stop()
    }

    activeSources.clear()
  }

  function play(entity, name) {
    const { volume = DEFAULT_VOLUME, loop } = entity.sounds[name] || {}
    const audioBuffer = audioBufferCache.get(name)

    if (!audioBuffer) return

    activeSources.get(name)?.stop()

    const source = context().createBufferSource()
    const gainNode = context().createGain()

    source.buffer = audioBuffer
    gainNode.gain.value = volume

    source.connect(gainNode)
    gainNode.connect(context().destination)

    source.loop = loop
    source.start()

    activeSources.set(name, source)
  }

  function stop(name) {
    const source = activeSources.get(name)
    source?.stop()
    activeSources.delete(name)
  }

  return {
    create(entity) {
      if (entity) players.set(entity.id, { play, stop })

      // Browsers keep an AudioContext suspended until the user interacts with
      // the page, so playback would be silently dropped until then.
      window.addEventListener("pointerdown", resume)
      window.addEventListener("keydown", resume)
    },

    async init(entity) {
      const sounds = entity.sounds || {}

      await Promise.all(
        Object.entries(sounds).map(([name, { url }]) =>
          load(context(), audioBufferCache, name, url),
        ),
      )
    },

    // A hidden page goes quiet, and its sound comes back with it. Browsers keep
    // playing Web Audio in a background tab, so a game would go on sounding from a
    // tab the player has left. Suspending the context rather than stopping the
    // sources keeps every sound where it was, music included. A context still
    // waiting for the user's first gesture is left waiting: resuming it without one
    // is refused by autoplay policy (https://developer.chrome.com/blog/autoplay).
    visibilityChange(entity, state) {
      if (state === "hidden") {
        if (audioContext?.state !== "running") return
        audioContext.suspend()
        hushed = true
        return
      }
      if (!hushed) return
      hushed = false
      audioContext.resume()
    },

    stop: release,

    destroy(entity) {
      if (entity) players.delete(entity.id)
      release()
    },
  }
}

/**
 * Fetches and decodes one sound. A sound that is missing, or that the browser
 * cannot decode, is reported and skipped: losing one effect is not worth refusing
 * to start.
 */
async function load(context, cache, name, url) {
  try {
    const response = await fetch(url)

    if (!response.ok) {
      console.warn(`Sound '${name}' could not be fetched from ${url}`)
      return
    }

    const audioBuffer = await context.decodeAudioData(
      await response.arrayBuffer(),
    )

    cache.set(name, audioBuffer)
  } catch (error) {
    console.warn(`Sound '${name}' could not be loaded from ${url}`, error)
  }
}
