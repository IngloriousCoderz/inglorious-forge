import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { PasswordInput } from "."

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(PasswordInput.render(props), container)
  return container
}

describe("password input", () => {
  it("hides the password unless it is visible", () => {
    const hidden = show({ id: "password", label: "Password" })
    expect(hidden.querySelector("input").type).toBe("password")
    expect(hidden.querySelector("button")).toBeNull()
    hidden.remove()

    const shown = show({ id: "password", label: "Password", isVisible: true })
    expect(shown.querySelector("input").type).toBe("text")
    shown.remove()
  })

  it("asks to show or hide it with a toggle button", () => {
    const onVisibilityToggle = vi.fn()
    const container = show({
      id: "password",
      label: "Password",
      toggleLabel: "Mostra la password",
      onVisibilityToggle,
    })

    const button = container.querySelector("button")
    expect(button.getAttribute("aria-label")).toBe("Mostra la password")
    expect(button.getAttribute("aria-pressed")).toBe("false")
    button.click()

    expect(onVisibilityToggle).toHaveBeenCalledWith(true)
    container.remove()
  })

  it("keeps the input's own props off the field", () => {
    const container = show({
      id: "password",
      label: "Password",
      autocomplete: "current-password",
      onVisibilityToggle: () => {},
    })

    const input = container.querySelector("input")
    expect(input.getAttribute("autocomplete")).toBe("current-password")
    expect(input.hasAttribute("isvisible")).toBe(false)
    expect(input.hasAttribute("togglelabel")).toBe(false)
    container.remove()
  })
})
