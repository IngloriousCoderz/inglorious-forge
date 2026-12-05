import type { Vector3 } from "@inglorious/utils/vector.js"

import type { Entity } from "../index"

/** An entity showing one still picture at a time, changing through black. */
export interface FilmEntity extends Omit<Entity, "size"> {
  position: Vector3
  /** The image id on screen, or `null` for black. */
  shot: string | null
  /** The shot before the last cut. */
  previous: string | null
  /** Seconds the shot has been on screen. */
  shotTime: number
  /** How long the previous shot had been on screen when it was cut. */
  previousTime: number
  /** Seconds since the last cut. */
  cutTime: number
  /** How long a cut lasts, out and in together. */
  cutSeconds: number
  /** How much a shot zooms in: 0.06 is 6%. */
  pushIn: number
  /** Over how long a shot zooms in, then holds. */
  pushSeconds: number
  /** The frame's width and height; the whole game without one. */
  size?: Vector3 | readonly [width: number, height: number]
  /** The point the push-in closes on, as fractions of the frame from its bottom left. */
  focus?: readonly [x: number, y: number]
  layer?: number
}

export interface FilmOptions {
  /** Defaults to `"film"`. */
  id?: string
  type?: string
  /** Defaults to 0.6. */
  cutSeconds?: number
  /** Defaults to 0.06. */
  pushIn?: number
  /** Defaults to 12. */
  pushSeconds?: number
  size?: Vector3 | readonly [width: number, height: number]
  focus?: readonly [x: number, y: number]
  layer?: number
  [key: string]: unknown
}

/** A film entity showing black. */
export function createFilm(options?: FilmOptions): FilmEntity

/** Keeps time for the shot and the cut; shots change with `cut`. */
export function film(): {
  update: (entity: FilmEntity, dt: number) => void
}

/** Changes the shot through black, from the film type's own handler. Same shot: nothing. */
export function cut(entity: FilmEntity, shot: string | null): void

/** How black the frame is now, from 0 (the shot fully visible) to 1. */
export function filmBlack(entity: FilmEntity): number

/** The shot to draw now (the outgoing one in the first half of a cut) and its time on screen. */
export function shownShot(entity: FilmEntity): {
  shot: string | null
  time: number
}

/** How much a shot on screen for `time` seconds is zoomed: from 1 to `1 + pushIn`. */
export function pushZoom(entity: FilmEntity, time: number): number

/**
 * An entity showing a title and an optional subtitle for a moment. Its `size` is the
 * title's font size, as for a text entity.
 */
export interface TitleCardEntity extends Omit<Entity, "size"> {
  position: Vector3
  title: string | null
  subtitle: string | null
  /** Seconds since the card was shown. */
  cardTime: number
  /** How long a card stays, fades included. */
  cardSeconds: number
  /** The title's font size. */
  size?: number
  font?: string
  weight?: string
  color?: string
  /** The band behind the text; `null` for none. */
  shade?: string | null
  layer?: number
}

export interface TitleCardOptions {
  /** Defaults to `"titleCard"`. */
  id?: string
  type?: string
  /** Defaults to 2. */
  cardSeconds?: number
  position?: Vector3
  size?: number
  font?: string
  weight?: string
  color?: string
  shade?: string | null
  layer?: number
  [key: string]: unknown
}

/** A title card entity showing nothing. */
export function createTitleCard(options?: TitleCardOptions): TitleCardEntity

/** Keeps time for the card showing. */
export function titleCard(): {
  update: (entity: TitleCardEntity, dt: number) => void
}

/** Shows a card from now, from the card type's own handler. */
export function showTitleCard(
  entity: TitleCardEntity,
  title: string,
  subtitle?: string | null,
): void

/** How opaque the card is now: in over 0.25 s, out over the last 0.5 s; 0 when none shows. */
export function titleCardOpacity(entity: TitleCardEntity): number
