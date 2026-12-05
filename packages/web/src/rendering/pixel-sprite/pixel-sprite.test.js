/**
 * @vitest-environment jsdom
 */
import { render } from "lit-html"
import { expect, test } from "vitest"

import { pixelSprite } from "./index.js"

const PALETTE = { A: "var(--accent)", P: "#ece8df" }

function draw(template) {
  const container = document.createElement("div")
  render(template, container)
  return container.querySelector("svg")
}

test("it should write one rect per run in a viewBox of one unit per pixel", () => {
  const svg = draw(pixelSprite(["AAP", ".A."], PALETTE))

  expect(svg.namespaceURI).toBe("http://www.w3.org/2000/svg")
  expect(svg.getAttribute("viewBox")).toBe("0 0 3 2")
  expect(svg.getAttribute("shape-rendering")).toBe("crispEdges")

  const rects = [...svg.querySelectorAll("rect")].map((rect) =>
    ["x", "y", "width", "height", "fill"].map((name) =>
      rect.getAttribute(name),
    ),
  )
  expect(rects).toStrictEqual([
    ["0", "0", "2", "1", "var(--accent)"],
    ["2", "0", "1", "1", "#ece8df"],
    ["1", "1", "1", "1", "var(--accent)"],
  ])
  expect(svg.querySelector("rect").namespaceURI).toBe(
    "http://www.w3.org/2000/svg",
  )
})

test("it should be decorative unless labelled", () => {
  const svg = draw(pixelSprite(["A"], PALETTE))

  expect(svg.getAttribute("aria-hidden")).toBe("true")
  expect(svg.hasAttribute("role")).toBe(false)
  expect(svg.hasAttribute("aria-label")).toBe(false)
  expect(svg.hasAttribute("class")).toBe(false)
})

test("it should be an image named by its label, with the class given", () => {
  const svg = draw(pixelSprite(["A"], PALETTE, { label: "Bit", class: "logo" }))

  expect(svg.getAttribute("role")).toBe("img")
  expect(svg.getAttribute("aria-label")).toBe("Bit")
  expect(svg.hasAttribute("aria-hidden")).toBe(false)
  expect(svg.getAttribute("class")).toBe("logo")
})
