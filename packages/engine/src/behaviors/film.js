import { v } from "@inglorious/utils/v.js"

// A film grammar for story-driven games, from the AGAIN hackathon game: one still picture
// per shot, cuts that dip through black, a slow push-in on every shot, and title cards.
// Cheap, and it makes a change of place feel directed rather than swapped.
//
// - A dip to black fades the outgoing shot out and the next one in, with black in between:
//   the fade-out/fade-in of film editing (Wikipedia, "Dissolve (filmmaking)", which covers
//   fades to and from black: https://en.wikipedia.org/wiki/Dissolve_(filmmaking)).
// - A push-in is a slow zoom on a still, the Ken Burns effect (Wikipedia, "Ken Burns
//   effect": "slow zooming and panning effects, and fading transitions between frames",
//   https://en.wikipedia.org/wiki/Ken_Burns_effect).
// - A title card is a line of text shown over the picture for a moment, the intertitle of
//   silent film (https://en.wikipedia.org/wiki/Intertitle).
//
// The state lives in entities, not in the renderer, so that it is saved, replayed and
// tested like everything else, and so that other entities can read it: a character drawn
// over the shot fades with it by reading `filmBlack`. Nothing here is random.
//
// Like every effect, a cut answers what happened in the game (`lifeStart`, `cardChosen`):
// the film's own type calls `cut` from its handlers. There is no `cut` event on purpose,
// for the reason given in `particles.js` for `burst`.
//
// Rejected: a crossfade (one shot dissolving into the next). Two pictures half-visible at
// once read as muddy for busy art, and it costs two full-screen draws per frame for the
// whole cut; the dip draws one.

const DEFAULT_FILM_ID = "film"
const FILM_TYPE = "Film"
const DEFAULT_CARD_ID = "titleCard"
const TITLE_CARD_TYPE = "TitleCard"
const NOTHING = 0
const WHOLE = 1
const HALF = 0.5
const TWICE = 2

// A dip to black lasting 0.6 s in all, as AGAIN's did: long enough to read as a cut,
// short enough not to hold up play, which is what a game's cuts must not do. Film editors
// use longer fades (a second or more) because nobody is waiting to press a button.
const DEFAULT_CUT_SECONDS = 0.6
// A 6% zoom over 12 s: slow enough to be felt rather than seen, as a Ken Burns move is. A
// larger zoom or a shorter time reads as the camera moving on purpose, which pulls the eye
// away from the play. After `pushSeconds` the shot holds.
const DEFAULT_PUSH_IN = 0.06
const DEFAULT_PUSH_SECONDS = 12
// A card stays 2 s: a short line read at a glance. It fades in quickly, so it lands with
// the moment it names, and out more slowly, so it does not vanish while being read.
const DEFAULT_CARD_SECONDS = 2
const CARD_FADE_IN = 0.25
const CARD_FADE_OUT = 0.5

/**
 * An entity showing one shot at a time: a still picture filling its frame, slowly pushing
 * in, that changes through black when the game calls `cut`. A shot is an image id, as
 * entities name images (see `behaviors/images.js`); `null` is black.
 *
 * Pair it with `film()` and draw it with `renderFilm` from
 * `@inglorious/renderer-2d/film.js`, which reads `position` as the frame's bottom left
 * corner and `size` as its width and height (the whole game when there is none), and
 * `focus` as the point the push-in closes on.
 *
 * @example
 * ```js
 * types: {
 *   Film: [
 *     { render: renderFilm },
 *     film(),
 *     { lifeStart(entity) { cut(entity, "bedroom") }, personDie(entity) { cut(entity, "grave") } },
 *   ],
 * },
 * entities: { film: createFilm({ layer: -20 }) },
 * ```
 *
 * @param {Object} [options]
 * @param {string} [options.id="film"]
 * @param {number} [options.cutSeconds=0.6] - How long a cut lasts, out and in together.
 * @param {number} [options.pushIn=0.06] - How much a shot zooms in: 0.06 is 6%.
 * @param {number} [options.pushSeconds=12] - Over how long; then it holds.
 * @returns {Object} The entity, of type `Film` unless `type` says otherwise, showing black.
 *   Any other option (`size`, `focus`, `layer`...) is kept on it for the renderer.
 */
export function createFilm({
  id = DEFAULT_FILM_ID,
  cutSeconds = DEFAULT_CUT_SECONDS,
  pushIn = DEFAULT_PUSH_IN,
  pushSeconds = DEFAULT_PUSH_SECONDS,
  ...rest
} = {}) {
  return {
    id,
    type: FILM_TYPE,
    position: v(NOTHING, NOTHING, NOTHING),
    shot: null,
    previous: null,
    shotTime: NOTHING,
    previousTime: NOTHING,
    cutTime: cutSeconds,
    cutSeconds,
    pushIn,
    pushSeconds,
    ...rest,
  }
}

/**
 * The behaviour of a film entity: it keeps time for the shot and the cut. Shots change
 * with `cut`, called by the film type's own handlers.
 */
export function film() {
  return {
    update(entity, dt) {
      entity.shotTime += dt
      entity.cutTime += dt
    },
  }
}

/**
 * Changes the shot through black: the shot on screen fades out over the first half of
 * the cut, the new one fades in over the second. From black (the first shot, or after a
 * cut to `null`) it only fades in; to `null` it only fades out. Cutting to the shot
 * already showing does nothing, so a handler can call it without checking.
 *
 * @param {Object} entity - A film entity, from `createFilm`.
 * @param {string | null} shot - An image id, or `null` for black.
 */
export function cut(entity, shot) {
  if (shot === entity.shot) return

  entity.previous = entity.shot
  entity.previousTime = entity.shotTime
  entity.shot = shot
  entity.shotTime = NOTHING
  entity.cutTime = NOTHING
}

/**
 * How black the frame is now, from 0 (the shot fully visible) to 1. Things drawn over the
 * shot multiply their opacity by `1 - filmBlack(film)` to fade with it.
 *
 * @param {Object} entity - A film entity.
 * @returns {number}
 */
export function filmBlack(entity) {
  const progress = entity.cutTime / entity.cutSeconds
  if (progress >= WHOLE) return entity.shot === null ? WHOLE : NOTHING

  // From black there is nothing to fade out: the whole cut fades in.
  if (entity.previous === null) return WHOLE - progress

  if (progress < HALF) return progress * TWICE
  if (entity.shot === null) return WHOLE
  return TWICE - progress * TWICE
}

/**
 * The shot to draw now and how long it has been on screen: during the first half of a
 * cut, the one going out, still pushing in; otherwise the current one.
 *
 * @param {Object} entity - A film entity.
 * @returns {{ shot: string | null, time: number }}
 */
export function shownShot(entity) {
  const progress = entity.cutTime / entity.cutSeconds
  if (progress < HALF && entity.previous !== null) {
    return { shot: entity.previous, time: entity.previousTime + entity.cutTime }
  }
  return { shot: entity.shot, time: entity.shotTime }
}

/**
 * How much a shot that has been on screen for `time` seconds is zoomed: 1 when it
 * starts, growing evenly to `1 + pushIn` over `pushSeconds`, then holding.
 *
 * @param {Object} entity - A film entity.
 * @param {number} time - Seconds, from `shownShot`.
 * @returns {number}
 */
export function pushZoom(entity, time) {
  return WHOLE + entity.pushIn * Math.min(time / entity.pushSeconds, WHOLE)
}

/**
 * An entity showing a title card for a moment: a title, and a smaller subtitle under it
 * if there is one ("Life #3", "Age 18"). A separate entity from the film, so it can be
 * drawn over what stands in front of the shot.
 *
 * Pair it with `titleCard()` and draw it with `renderTitleCard` from
 * `@inglorious/renderer-2d/film.js`, centred on its `position`, with its `size` (the
 * title's font size), `font`, `weight`, `color` and `shade` (the band behind the text).
 *
 * @example
 * ```js
 * types: {
 *   TitleCard: [
 *     { render: renderTitleCard },
 *     titleCard(),
 *     { lifeStart(entity, life) { showTitleCard(entity, `Life #${life.number}`, `Age ${life.age}`) } },
 *   ],
 * },
 * entities: { titleCard: createTitleCard({ position: v(640, 480, 0), layer: 10 }) },
 * ```
 *
 * @param {Object} [options]
 * @param {string} [options.id="titleCard"]
 * @param {number} [options.cardSeconds=2] - How long a card stays, fades included.
 * @returns {Object} The entity, of type `TitleCard` unless `type` says otherwise, showing
 *   nothing. Any other option is kept on it for the renderer.
 */
export function createTitleCard({
  id = DEFAULT_CARD_ID,
  cardSeconds = DEFAULT_CARD_SECONDS,
  ...rest
} = {}) {
  return {
    id,
    type: TITLE_CARD_TYPE,
    position: v(NOTHING, NOTHING, NOTHING),
    title: null,
    subtitle: null,
    cardTime: cardSeconds,
    cardSeconds,
    ...rest,
  }
}

/** The behaviour of a title card entity: it keeps time for the card showing. */
export function titleCard() {
  return {
    update(entity, dt) {
      entity.cardTime += dt
    },
  }
}

/**
 * Shows a card from now, replacing the one showing if any. Call it from the card type's
 * own handlers.
 *
 * @param {Object} entity - A title card entity, from `createTitleCard`.
 * @param {string} title
 * @param {string | null} [subtitle=null]
 */
export function showTitleCard(entity, title, subtitle = null) {
  entity.title = title
  entity.subtitle = subtitle
  entity.cardTime = NOTHING
}

/**
 * How opaque the card is now: it fades in over a quarter of a second, holds, and fades
 * out over the last half second of `cardSeconds`. 0 when no card is showing.
 *
 * @param {Object} entity - A title card entity.
 * @returns {number}
 */
export function titleCardOpacity(entity) {
  const { title, cardTime, cardSeconds } = entity
  if (title === null || cardTime >= cardSeconds) return NOTHING

  return Math.max(
    NOTHING,
    Math.min(
      cardTime / CARD_FADE_IN,
      WHOLE,
      (cardSeconds - cardTime) / CARD_FADE_OUT,
    ),
  )
}
