/**
 * @vitest-environment jsdom
 */
import { render } from "lit-html"
import { describe, expect, it } from "vitest"

import { spread } from "../../directives/spread.js"
import { html } from "../../index.js"

describe("spread", () => {
  describe("in the browser", () => {
    it("reuses the template while the names stay the same", () => {
      const view = (id) => html`<div ${spread({ id })}></div>`

      expect(view("a").strings).toBe(view("b").strings)
      expect(view("a").strings).not.toBe(view(true).strings)
    })

    it("still applies properties and the props the element binds", () => {
      const container = document.createElement("div")
      render(
        html`<div role="group" ${spread({ role: "list", tabIndex: 3 })}></div>`,
        container,
      )
      const element = container.firstElementChild

      expect(element.getAttribute("role")).toBe("list")
      expect(element.tabIndex).toBe(3)
    })

    it("updates attributes on the same element", () => {
      const container = document.createElement("div")
      const view = (label) =>
        html`<a ${spread({ "aria-label": label, hidden: false })}></a>`

      render(view("One"), container)
      const element = container.firstElementChild
      render(view("Two"), container)

      expect(container.firstElementChild).toBe(element)
      expect(element.getAttribute("aria-label")).toBe("Two")
      expect(element.hasAttribute("hidden")).toBe(false)
    })

    it("never turns a function into an attribute", () => {
      const container = document.createElement("div")
      const onChange = () => {}
      render(html`<nav ${spread({ onChange })}></nav>`, container)

      expect(container.firstElementChild.getAttributeNames()).toEqual([])
    })
  })
})
