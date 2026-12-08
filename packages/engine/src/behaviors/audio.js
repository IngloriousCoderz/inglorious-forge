const DEFAULT_VOLUME = 1
const SILENT = 0

// What each Audio entity plays with, by id. Decoded buffers, sources and the
// AudioContext cannot live in the state: the store copies entities, and these
// objects cannot be cloned (https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm).
const players = new Map()

/**
 * What `playSound`, `stopSound` and an Audio entity's `create` go through, so the
 * test harness can listen to the sounds a game plays without a browser
 * (`createGame`'s `playedSounds`), and load none.
 */
export const speaker = {
  load(entity) {
    return players.get(entity.id)?.load(entity.sounds)
  },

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
 * Stops one of the Audio entity's sounds, by name: every copy still playing.
 *
 * @param {Object} entity - The Audio entity, as its handler was given it.
 * @param {string} name - A key of its `sounds`.
 */
export function stopSound(entity, name) {
  speaker.stop(entity, name)
}

/**
 * The behaviour of an Audio entity: loads its `sounds`, plays them through
 * `playSound` and `stopSound`, goes quiet while the page is hidden, and follows
 * the entity's `volume` and `muted`. Each Audio entity has its own sounds and
 * levels, through one context shared by all of them; one added while the game runs
 * loads its sounds when it is created.
 */
export function audio() {
  const rigs = new Map()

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

  function unlock() {
    stopListening()
    context().resume()
    for (const rig of rigs.values()) rig.playPending()
  }

  function stopListening() {
    window.removeEventListener("pointerdown", unlock)
    window.removeEventListener("keydown", unlock)
  }

  function rigFor(entity) {
    let rig = rigs.get(entity.id)
    if (!rig) {
      rig = createRig(context)
      rigs.set(entity.id, rig)
    }
    return rig
  }

  return {
    create(entity) {
      if (entity) {
        const rig = rigFor(entity)
        rig.setLevels(entity)
        players.set(entity.id, rig)
        speaker.load(entity)
      }

      // Browsers keep an AudioContext suspended until the user interacts with
      // the page, so playback would be silently dropped until then.
      window.addEventListener("pointerdown", unlock)
      window.addEventListener("keydown", unlock)
    },

    init(entity) {
      return rigFor(entity).load(entity.sounds)
    },

    audioVolumeChange(entity, volume) {
      entity.volume = volume
      rigs.get(entity.id)?.setLevels(entity)
    },

    audioMutedChange(entity, muted) {
      entity.muted = muted
      rigs.get(entity.id)?.setLevels(entity)
    },

    // A hidden page goes quiet, and its sound comes back with it. Browsers keep
    // playing Web Audio in a background tab, so a game would go on sounding from a
    // tab the player has left. Suspending the context rather than stopping the
    // sources keeps every sound where it was, music included; streamed music is
    // paused, or it would run on silently. A context still waiting for the user's
    // first gesture is left waiting: resuming it without one is refused by autoplay
    // policy (https://developer.chrome.com/blog/autoplay).
    visibilityChange(entity, state) {
      const rig = rigs.get(entity?.id)

      if (state === "hidden") {
        if (audioContext?.state === "running") {
          audioContext.suspend()
          hushed = true
        }
        if (hushed) rig?.hush()
        return
      }

      if (hushed) {
        hushed = false
        audioContext.resume()
      }
      rig?.wake()
    },

    stop() {
      stopListening()
      for (const rig of rigs.values()) rig.release()
    },

    destroy(entity) {
      const rig = rigs.get(entity?.id)
      rig?.release()
      rigs.delete(entity?.id)
      if (entity) players.delete(entity.id)
      if (!rigs.size) stopListening()
    },
  }
}

/**
 * What one Audio entity plays: its sounds, the copies playing, and the gain its
 * `volume` and `muted` set, made on the shared context when first needed.
 */
function createRig(context) {
  const buffers = new Map()
  const streams = new Map()
  const playing = new Map()
  // Looping streams waiting for the context to run: the first gesture, or the page shown again.
  const pending = new Set()
  const levels = { volume: DEFAULT_VOLUME, muted: false }
  let master
  let loading
  let isHushed = false

  function output() {
    if (!master) {
      master = context().createGain()
      master.connect(context().destination)
      applyLevels()
    }
    return master
  }

  function applyLevels() {
    if (master) master.gain.value = levels.muted ? SILENT : levels.volume
  }

  function isRunning() {
    return context().state === "running"
  }

  function play(entity, name) {
    const { volume = DEFAULT_VOLUME, loop = false } =
      entity.sounds?.[name] || {}

    if (streams.has(name)) {
      playStream(name, volume, loop)
      return
    }

    const audioBuffer = buffers.get(name)
    if (!audioBuffer) return

    // A one-shot asked for before the first gesture, or while the page is hidden,
    // would wait in the suspended context and burst out with the others when it runs.
    if (!loop && !isRunning()) return
    if (loop) stop(name)

    const destination = output()
    const source = context().createBufferSource()
    const gainNode = context().createGain()

    source.buffer = audioBuffer
    source.loop = loop
    gainNode.gain.value = volume

    source.connect(gainNode)
    gainNode.connect(destination)

    const copies = playing.get(name) ?? new Set()
    playing.set(name, copies)
    copies.add(source)
    source.onended = () => copies.delete(source)

    source.start()
  }

  function playStream(name, volume, loop) {
    const { element, gainNode } = streams.get(name)

    element.loop = loop
    element.currentTime = 0
    gainNode.gain.value = volume

    if (isRunning()) {
      element.play()?.catch(warnRefused(name))
      return
    }

    if (loop) pending.add(name)
  }

  function stop(name) {
    for (const source of playing.get(name) ?? []) {
      source.stop()
    }
    playing.delete(name)

    pending.delete(name)
    const stream = streams.get(name)
    if (stream) {
      stream.element.pause()
      stream.element.currentTime = 0
    }
  }

  function playPending() {
    for (const name of pending) {
      streams.get(name)?.element.play()?.catch(warnRefused(name))
    }
    pending.clear()
  }

  return {
    play,
    stop,
    playPending,

    load(sounds = {}) {
      loading ??= Promise.all(
        Object.entries(sounds).map(([name, { url, stream }]) =>
          stream
            ? streams.set(name, openStream(context(), output(), name, url))
            : load(context(), buffers, name, url),
        ),
      )
      return loading
    },

    setLevels({ volume = DEFAULT_VOLUME, muted = false }) {
      levels.volume = volume
      levels.muted = muted
      applyLevels()
    },

    hush() {
      isHushed = true
      for (const [name, { element }] of streams) {
        if (element.paused) continue
        element.pause()
        if (element.loop) pending.add(name)
      }
    },

    wake() {
      if (!isHushed) return
      isHushed = false
      playPending()
    },

    release() {
      for (const name of [...playing.keys(), ...streams.keys()]) {
        stop(name)
      }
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

/**
 * A sound played from an `<audio>` element as it downloads, for music: decoded
 * whole, a three-minute track would take tens of megabytes and hold up the start.
 * It goes through the same context, so it follows the volume and goes quiet with it.
 */
function openStream(context, master, name, url) {
  const element = new Audio()
  element.crossOrigin = "anonymous"
  element.preload = "auto"
  element.addEventListener("error", () =>
    console.warn(`Sound '${name}' could not be streamed from ${url}`),
  )
  element.src = url

  const gainNode = context.createGain()
  context.createMediaElementSource(element).connect(gainNode)
  gainNode.connect(master)

  return { element, gainNode }
}

function warnRefused(name) {
  return (error) => {
    if (error?.name === "AbortError") return
    console.warn(`Sound '${name}' could not play`, error)
  }
}
