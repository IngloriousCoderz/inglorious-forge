import type { GameApi } from "@inglorious/engine"
import type {
  FilmEntity,
  TitleCardEntity,
} from "@inglorious/engine/behaviors/film.js"

/** Draws black, then the shot on screen pushing in, as visible as the cut allows. */
export function renderFilm(
  entity: FilmEntity,
  ctx: CanvasRenderingContext2D,
  api: GameApi,
): void

/**
 * Draws a picture covering a `width` × `height` frame whose bottom left corner is at the
 * origin, zoomed on `focus` (fractions of the frame, y up) and clipped to the frame.
 */
export function drawShot(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  width: number,
  height: number,
  zoom?: number,
  focus?: readonly [x: number, y: number],
): void

/** Draws the title card while it shows, centred on its position, over a band across the game. */
export function renderTitleCard(
  entity: TitleCardEntity,
  ctx: CanvasRenderingContext2D,
  api: GameApi,
): void
