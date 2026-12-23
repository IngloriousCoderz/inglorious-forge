import { html } from "@inglorious/web"
import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { SignInForm } from "."

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(SignInForm.render(props), container)
  return container
}

const EMAIL = html`<input name="email" value="giada@example.com" />`

describe("sign-in form", () => {
  it("is a form named by its title", () => {
    const container = show({ title: "Welcome", children: EMAIL })

    const form = container.querySelector("form")
    const title = container.querySelector(
      `#${form.getAttribute("aria-labelledby")}`,
    )
    expect(title.tagName).toBe("H1")
    expect(title.textContent.trim()).toBe("Welcome")
    expect(form.noValidate).toBe(false)
    container.remove()
  })

  it("sends the form's data", () => {
    const onSubmit = vi.fn()
    const container = show({ title: "Welcome", children: EMAIL, onSubmit })

    container.querySelector('button[type="submit"]').click()

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit.mock.calls[0][0].get("email")).toBe("giada@example.com")
    container.remove()
  })

  it("goes back and runs the other actions", () => {
    const onBack = vi.fn()
    const onResend = vi.fn()
    const container = show({
      title: "Check your inbox",
      titleElement: "h2",
      message: "We sent a code",
      backLabel: "Change email",
      onBack,
      actions: [{ label: "Resend", onClick: onResend }],
    })

    expect(container.querySelector("h2")).not.toBeNull()
    const buttons = [...container.querySelectorAll('button[type="button"]')]
    buttons.find((button) => button.textContent.includes("Change")).click()
    buttons.find((button) => button.textContent.includes("Resend")).click()

    expect(onBack).toHaveBeenCalledOnce()
    expect(onResend).toHaveBeenCalledOnce()
    container.remove()
  })

  it("shows the error and the busy label, with the buttons disabled", () => {
    const container = show({
      title: "Welcome back",
      error: "Wrong password",
      submitLabel: "Sign in",
      busyLabel: "Signing in…",
      isBusy: true,
      actions: [{ label: "Forgot password?", onClick: () => {} }],
    })

    expect(
      container.querySelector(".iw-sign-in-form-error").textContent,
    ).toContain("Wrong password")
    const submit = container.querySelector('button[type="submit"]')
    expect(submit.textContent.trim()).toBe("Signing in…")
    for (const button of container.querySelectorAll("button")) {
      expect(button.disabled).toBe(true)
    }
    container.remove()
  })
})
