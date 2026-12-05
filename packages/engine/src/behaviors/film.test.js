import { expect, test } from "vitest"

import {
  createFilm,
  createTitleCard,
  cut,
  film,
  filmBlack,
  pushZoom,
  shownShot,
  showTitleCard,
  titleCard,
  titleCardOpacity,
} from "./film.js"

function play(entity, seconds) {
  film().update(entity, seconds)
}

test("it should make a film entity showing black, with AGAIN's timings", () => {
  const entity = createFilm({ layer: -20 })

  expect(entity.id).toBe("film")
  expect(entity.type).toBe("Film")
  expect(entity.layer).toBe(-20)
  expect(entity.position).toStrictEqual([0, 0, 0])
  expect(entity.shot).toBeNull()
  expect(entity.cutSeconds).toBe(0.6)
  expect(entity.pushIn).toBe(0.06)
  expect(entity.pushSeconds).toBe(12)
  expect(filmBlack(entity)).toBe(1)
})

test("it should fade the first shot in from black over the whole cut", () => {
  const entity = createFilm({ cutSeconds: 1 })

  cut(entity, "bedroom")
  expect(filmBlack(entity)).toBe(1)
  expect(shownShot(entity).shot).toBe("bedroom")

  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(0.75)

  play(entity, 0.75)
  expect(filmBlack(entity)).toBe(0)
})

test("it should dip through black between two shots", () => {
  const entity = createFilm({ cutSeconds: 1 })
  cut(entity, "bedroom")
  play(entity, 5)

  cut(entity, "club")
  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(0.5)
  expect(shownShot(entity)).toStrictEqual({ shot: "bedroom", time: 5.25 })

  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(1)
  expect(shownShot(entity)).toStrictEqual({ shot: "club", time: 0.5 })

  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(0.5)

  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(0)
})

test("it should fade out and stay black after a cut to nothing", () => {
  const entity = createFilm({ cutSeconds: 1 })
  cut(entity, "bedroom")
  play(entity, 1)

  cut(entity, null)
  play(entity, 0.25)
  expect(filmBlack(entity)).toBe(0.5)

  play(entity, 0.5)
  expect(filmBlack(entity)).toBe(1)
  expect(shownShot(entity).shot).toBeNull()

  play(entity, 10)
  expect(filmBlack(entity)).toBe(1)
})

test("it should not cut to the shot already showing", () => {
  const entity = createFilm()
  cut(entity, "bedroom")
  play(entity, 3)

  cut(entity, "bedroom")

  expect(entity.shotTime).toBe(3)
  expect(filmBlack(entity)).toBe(0)
})

test("it should push in evenly, then hold", () => {
  const entity = createFilm({ pushIn: 0.1, pushSeconds: 10 })

  expect(pushZoom(entity, 0)).toBe(1)
  expect(pushZoom(entity, 5)).toBeCloseTo(1.05)
  expect(pushZoom(entity, 10)).toBeCloseTo(1.1)
  expect(pushZoom(entity, 60)).toBeCloseTo(1.1)
})

test("it should make a title card entity showing nothing", () => {
  const entity = createTitleCard({ size: 48 })

  expect(entity.id).toBe("titleCard")
  expect(entity.type).toBe("TitleCard")
  expect(entity.size).toBe(48)
  expect(entity.cardSeconds).toBe(2)
  expect(titleCardOpacity(entity)).toBe(0)
})

test("it should fade a card in quickly, hold it, and fade it out slowly", () => {
  const entity = createTitleCard()
  const step = (seconds) => titleCard().update(entity, seconds)

  showTitleCard(entity, "Life #3", "Age 18")
  expect(entity.title).toBe("Life #3")
  expect(entity.subtitle).toBe("Age 18")
  expect(titleCardOpacity(entity)).toBe(0)

  step(0.125)
  expect(titleCardOpacity(entity)).toBe(0.5)

  step(0.875)
  expect(titleCardOpacity(entity)).toBe(1)

  step(0.75)
  expect(titleCardOpacity(entity)).toBeCloseTo(0.5)

  step(0.25)
  expect(titleCardOpacity(entity)).toBe(0)
})

test("it should start over when a new card replaces the one showing", () => {
  const entity = createTitleCard()
  showTitleCard(entity, "Life #3")
  titleCard().update(entity, 1)

  showTitleCard(entity, "Age 19")

  expect(entity.subtitle).toBeNull()
  expect(entity.cardTime).toBe(0)
})
