import { afterEach, beforeEach, expect, test, vi } from "vitest"

import {
  choiceInAddress,
  countInAddress,
  noteInAddress,
  notePageInAddress,
  pageInAddress,
} from "./address.js"

let location

beforeEach(() => {
  location = { pathname: "/level-2", search: "?tank=base&seed=3", hash: "" }
  vi.stubGlobal("location", location)
  vi.stubGlobal("history", {
    replaceState(state, title, address) {
      const url = new URL(address, "http://game.test")
      location.pathname = url.pathname
      location.search = url.search
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test("it should read the page and the query", () => {
  expect(pageInAddress()).toBe("level-2")
  expect(choiceInAddress("tank", ["base", "still"], "still")).toBe("base")
  expect(choiceInAddress("tank", ["still"], "still")).toBe("still")
  expect(countInAddress("seed", 1)).toBe(3)
  expect(countInAddress("lives", 1)).toBe(1)
})

test("it should refuse a count that is not a whole number above zero", () => {
  location.search = "?seed=0&lives=2.5&level=x"

  expect(countInAddress("seed", 1)).toBe(1)
  expect(countInAddress("lives", 3)).toBe(3)
  expect(countInAddress("level", 4)).toBe(4)
})

test("it should note values in the query, keeping the rest", () => {
  noteInAddress({ seed: 4 })

  expect(location.pathname).toBe("/level-2")
  expect(location.search).toBe("?tank=base&seed=4")
})

test("it should note a page only in place of the root or another page", () => {
  notePageInAddress("level-3", ["level-2", "level-3"])
  expect(location.pathname).toBe("/level-3")

  location.pathname = "/html/123/index.html"
  notePageInAddress("level-2", ["level-2", "level-3"])
  expect(location.pathname).toBe("/html/123/index.html")

  location.pathname = "/"
  notePageInAddress("level-2", ["level-2"])
  expect(location.pathname).toBe("/level-2")
})

test("it should read fallbacks and note nothing outside a browser", () => {
  vi.unstubAllGlobals()

  expect(pageInAddress()).toBe("")
  expect(countInAddress("seed", 1)).toBe(1)
  expect(() => noteInAddress({ seed: 2 })).not.toThrow()
})
