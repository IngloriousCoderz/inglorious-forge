import { html } from "@inglorious/web"
import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { SignInOptions } from "."

const PROVIDERS = [
  { id: "google", label: "Continue with Google" },
  { id: "apple", label: "Continue with Apple", color: "contrast" },
]

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(SignInOptions.render(props), container)
  return container
}

describe("sign-in options", () => {
  it("renders nothing without providers or passkeys", () => {
    const container = show({})

    expect(container.querySelector(".iw-sign-in-options")).toBeNull()
    container.remove()
  })

  it("signs in with the chosen provider or a passkey", () => {
    const onProvider = vi.fn()
    const onPasskey = vi.fn()
    const container = show({ providers: PROVIDERS, onProvider, onPasskey })

    const buttons = [...container.querySelectorAll("button")]
    expect(buttons.map((button) => button.textContent.trim())).toEqual([
      "Continue with Google",
      "Continue with Apple",
      "Sign in with a passkey",
    ])
    buttons[1].click()
    buttons[2].click()

    expect(onProvider).toHaveBeenCalledWith("apple")
    expect(onPasskey).toHaveBeenCalledOnce()
    expect(buttons[1].classList).toContain("iw-button-contrast")
    container.remove()
  })

  it("has a divider and a footer, and disables the buttons while busy", () => {
    const container = show({
      providers: PROVIDERS,
      dividerLabel: "oppure",
      isDisabled: true,
      children: html`<a href="/terms">Terms</a>`,
    })

    expect(
      container.querySelector(".iw-sign-in-options-divider").textContent.trim(),
    ).toBe("oppure")
    expect(
      container.querySelector(".iw-sign-in-options-footer a"),
    ).not.toBeNull()
    for (const button of container.querySelectorAll("button")) {
      expect(button.disabled).toBe(true)
    }
    container.remove()
  })

  it("leaves the divider out on request", () => {
    const container = show({ providers: PROVIDERS, hasDivider: false })

    expect(container.querySelector(".iw-sign-in-options-divider")).toBeNull()
    container.remove()
  })
})
