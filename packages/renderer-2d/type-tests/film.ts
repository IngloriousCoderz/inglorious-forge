import type { GameApi } from "@inglorious/engine"
import {
  createFilm,
  createTitleCard,
} from "@inglorious/engine/behaviors/film.js"

import { drawShot, renderFilm, renderTitleCard } from "../types/film"

declare const ctx: CanvasRenderingContext2D
declare const api: GameApi
declare const backdrop: HTMLImageElement

renderFilm(createFilm(), ctx, api)
renderTitleCard(createTitleCard(), ctx, api)
drawShot(ctx, backdrop, 1280, 720)
drawShot(ctx, backdrop, 1280, 400, 1.06, [0.5, 0.2])

// @ts-expect-error a title card is not a film
renderFilm(createTitleCard(), ctx, api)
