import { html } from "@inglorious/web"
import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { UpdateRequired } from "."

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(UpdateRequired.render(props), container)
  return container
}

describe("update required", () => {
  it("is a section named by its title, with the logo and why", () => {
    const container = show({ logo: html`<img alt="Acme" />` })

    const section = container.querySelector(".iw-update-required")
    const title = container.querySelector(
      `#${section.getAttribute("aria-labelledby")}`,
    )
    expect(title.tagName).toBe("H1")
    expect(title.textContent.trim()).toBe("Time to update")
    expect(container.querySelector("img")).not.toBeNull()
    expect(container.textContent).toContain("no longer supported")
    expect(container.querySelector("button")).toBeNull()
    container.remove()
  })

  it("updates with its button", () => {
    const onUpdate = vi.fn()
    const container = show({
      title: "Aggiorna l'app",
      titleElement: "h2",
      updateLabel: "Aggiorna",
      onUpdate,
    })

    expect(container.querySelector("h2").textContent.trim()).toBe(
      "Aggiorna l'app",
    )
    container.querySelector("button").click()

    expect(onUpdate).toHaveBeenCalledOnce()
    container.remove()
  })
})
