import {
  createFilm,
  createTitleCard,
  cut,
  film,
  filmBlack,
  type FilmEntity,
  pushZoom,
  shownShot,
  showTitleCard,
  titleCard,
  titleCardOpacity,
} from "../types/behaviors/film"

const screen = createFilm({ size: [1280, 400], focus: [0.5, 0.2], layer: -20 })
cut(screen, "bedroom")
cut(screen, null)
film().update(screen, 1 / 60)

const { shot, time }: { shot: string | null; time: number } = shownShot(screen)
const visible: number = 1 - filmBlack(screen)
const zoom: number = pushZoom(screen, time)

export const handlers = {
  lifeStart(entity: FilmEntity) {
    cut(entity, "bedroom")
  },
}

const card = createTitleCard({ size: 52, shade: null, cardSeconds: 3 })
showTitleCard(card, "Life #3", "Age 18")
showTitleCard(card, "Age 19")
titleCard().update(card, 1 / 60)
const opacity: number = titleCardOpacity(card)

// @ts-expect-error a shot is an image id, not an image
cut(screen, new Image())

export { opacity, shot, visible, zoom }
