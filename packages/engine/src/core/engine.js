import { createApi } from "@inglorious/store/api.js"
import { createDevtools } from "@inglorious/store/client/devtools.js"
import { multiplayerMiddleware } from "@inglorious/store/client/multiplayer-middleware.js"
import { createStore } from "@inglorious/store/store.js"
import { augmentType } from "@inglorious/store/types.js"
import {
  ensureArray,
  isArray,
} from "@inglorious/utils/data-structures/array.js"
import { isFunction } from "@inglorious/utils/functions"
import { extendWith, isObject } from "@inglorious/utils/object.js"
import { v } from "@inglorious/utils/v.js"
import { isVector } from "@inglorious/utils/vector.js"

import { audio } from "../behaviors/audio.js"
import { game } from "../behaviors/game.js"
import { images } from "../behaviors/images.js"
import { coreEvents } from "./core-events.js"
import { Loop } from "./loops/index.js"
import { assertTypesAreDeclared } from "./types.js"

/**
 * @type {{loop: {type: LoopType, fps: number}, updateStrategy: UpdateStrategy, systems: Array, renderers: Renderer[], types: Object, entities: Object}}
 *   `loop.type` is a {@link LoopType} and defaults to "animationFrame"; `loop.fps` is
 *   what the loops that have a rate measure themselves against, and is ignored by the
 *   ones that do not.
 *
 *   `updateStrategy` defaults to "copy-on-dispatch". A game hands `update` to most of
 *   its entities every frame, and writes to them, so structural sharing's one saving,
 *   leaving untouched entities uncopied, rarely applies; what it costs is a proxy on
 *   every object a handler reaches. One entity holding a plain world of 300 organisms
 *   (the SWARM hackathon game) took 14 ms a frame through the draft proxy, 0.6 ms
 *   copied, against 0.35 ms for the bare tick. Immer, whose drafts Mutative follows,
 *   says the same of large drafts: https://immerjs.github.io/immer/performance/.
 *   Rejected: an opaque-value escape hatch (a class instance or typed array, which the
 *   proxy passes through and the game changes in place) is as fast but leaves past
 *   states sharing the live world, so time travel and replays lie. A game can still
 *   choose "structural-sharing".
 *
 *   `renderers` draw the state each frame's events left, outside the store, so nothing
 *   is copied for them.
 */
const DEFAULT_GAME_CONFIG = {
  loop: { type: "animationFrame", fps: 60 },

  updateStrategy: "copy-on-dispatch",

  systems: [],

  renderers: [],

  types: {
    Game: [game()],
    Audio: [audio()],
    Images: [images()],
  },

  entities: {
    // eslint-disable-next-line no-magic-numbers
    game: { type: "Game", size: v(800, 600) },
    audio: { type: "Audio", sounds: {} },
    images: { type: "Images", images: {} },
  },
}

const ONE_SECOND = 1000

/**
 * Engine class responsible for managing the game loop, state, and rendering.
 */
export class Engine {
  /**
   * @param {...Object} gameConfigs - Game-specific configurations.
   */
  constructor(...gameConfigs) {
    this._config = extendWith(merger, DEFAULT_GAME_CONFIG, ...gameConfigs)

    assertTypesAreDeclared(this._config)

    const devMode = this._config.entities.game?.devMode
    this._devMode = devMode

    const middlewares = []

    const multiplayer = this._config.entities.game?.multiplayer
    if (multiplayer) {
      middlewares.push(
        multiplayerMiddleware({
          ...multiplayer,
          blacklist: [...coreEvents, ...(multiplayer.blacklist ?? [])],
        }),
      )
      // A host sends its whole state to the players: the key must not be in it.
      if (multiplayer.hostKey) this._config = withoutHostKey(this._config)
    }

    this._store = createStore({
      ...this._config,
      middlewares,
      updateMode: "manual",
      devMode: Boolean(devMode),
    })
    this._api = createApi(this._store)
    this._loop = new Loop[this._config.loop.type]()

    this._devtools = createDevtools({
      blacklist: coreEvents,
      updateMode: "manual",
    })
    if (this._devMode) {
      this._devtools.connect(this._store)
    }
  }

  async init() {
    return Promise.all(
      Object.entries(this._config.entities).map(([id, entity]) => {
        const originalType = this._config.types[entity.type]
        const type = augmentType(originalType)
        return type.init?.({ id, ...entity }, null, this._api)
      }),
    )
  }

  /**
   * Starts the game engine, initializing the loop and notifying the store.
   */
  start() {
    this._store.notify("start")
    globalThis.document?.addEventListener?.(
      "visibilitychange",
      this._onVisibilityChange,
    )
    this._loop.start(this, ONE_SECOND / this._config.loop.fps)
  }

  /**
   * Stops the game engine, halting the loop and notifying the store. A game does
   * this by notifying `quit`, which sets the flag the engine reads after each frame.
   */
  stop() {
    globalThis.document?.removeEventListener?.(
      "visibilitychange",
      this._onVisibilityChange,
    )
    this._store.notify("stop")
    this._store.update()
    this._loop.stop()
  }

  /**
   * The page was hidden (another tab, a minimised window) or shown again: the game
   * hears `visibilityChange` with the document's `visibilityState`, "hidden" or
   * "visible", named after the DOM event it comes from.
   *
   * Hidden, it is heard at once rather than queued for the next frame, because
   * browsers stop animation frames in a hidden page and throttle its timers, so the
   * next frame may come only when the page is shown again: too late to quiet the
   * sound. See MDN, Page Visibility API
   * (https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API), and
   * `requestAnimationFrame` ("paused in most browsers when running in background
   * tabs").
   *
   * Shown, the loop leaves out the time it was away (`skipGap`), so the game carries
   * on where it was rather than playing minutes in one frame; the cap on a frame's
   * time (`loops/max-dt.js`) stays for the gaps no event reports. It is heard in the
   * next frame, as any event.
   *
   * Nothing pauses by itself: whether to pause, open a menu or carry on is the
   * game's to decide, and pausing here would unpause, on return, a game the player
   * had paused.
   */
  _onVisibilityChange = () => {
    const state = document.visibilityState
    if (state === "hidden") {
      this._store.notify("visibilityChange", state)
      this._store.update()
      return
    }
    this._loop.skipGap()
    this._store.notify("visibilityChange", state)
  }

  /**
   * Returns the current game state.
   * @returns {Entities} The entities of the current state.
   */
  getState() {
    return this._store.getState()
  }

  /**
   * Tells the game something from outside it, as its own entities would with
   * `api.notify`: a file dropped on the page, a message from the host. The event is
   * handled in the next frame, with the others.
   *
   * @param {string} type - The event.
   * @param {*} [payload] - What comes with it.
   */
  notify(type, payload) {
    this._store.notify(type, payload)
  }

  /**
   * Updates the game state.
   *
   * @param {number} dt - Delta time since the last update in milliseconds.
   */
  update(dt) {
    // A frame already scheduled when the game quit still fires once.
    if (this._store.getState().game?.quit) {
      this.stop()
      return
    }

    this._store.notify("update", dt)
    const processedEvents = this._store.update()
    const entities = this._store.getState()

    if (entities.game?.quit) {
      this.stop()
      return
    }

    const newDevMode = entities.game?.devMode
    if (newDevMode !== this._devMode) {
      if (newDevMode) {
        this._devtools.connect(this._store)
      } else {
        this._devtools.disconnect()
      }
      this._devMode = newDevMode
    }

    const eventsToLog = processedEvents.filter(
      ({ type }) => !coreEvents.includes(type),
    )

    if (eventsToLog.length) {
      const action = {
        type: eventsToLog.map(({ type }) => type).join("|"),
        payload: eventsToLog,
      }
      this._devtools.send(action, entities)
    }

    this._config.renderers.forEach((render) => render(entities, this._api))
  }
}

function merger(targetValue, sourceValue) {
  if (
    isArray(targetValue) &&
    !isVector(targetValue) &&
    isBehavior(sourceValue)
  ) {
    return [...targetValue, ...ensureArray(sourceValue)]
  }
}

function isBehavior(value) {
  if (isArray(value)) return !isVector(value)

  return isObject(value) || isFunction(value)
}

/**
 * @typedef {Object.<string, Object>} Entity - An object representing an entity.
 * @typedef {Object.<string, Entity>} Entities - A collection of entities indexed by id.
 * @typedef {import("./loops/index.js").LoopType} LoopType - Which loop drives the game.
 * @typedef {import("@inglorious/store/store.js").UpdateStrategy} UpdateStrategy - How the store copies what an event changes.
 * @typedef {(entities: Entities, api: Object) => void} Renderer - Draws the world from the state a frame left.
 */

function withoutHostKey(config) {
  const { game } = config.entities
  // eslint-disable-next-line no-unused-vars
  const { hostKey, ...multiplayer } = game.multiplayer
  return {
    ...config,
    entities: { ...config.entities, game: { ...game, multiplayer } },
  }
}
