import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { PromptBar } from "."

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(PromptBar.render(props), container)
  return container
}

describe("prompt bar", () => {
  it("asks a question with an answer that agrees and one that declines", () => {
    const onAsk = vi.fn()
    const onDecline = vi.fn()
    const container = show({
      message: "Turn on notifications?",
      askLabel: "Notify me",
      onAsk,
      onDecline,
    })

    expect(container.textContent).toContain("Turn on notifications?")
    const [ask, decline] = container.querySelectorAll("button")
    expect(ask.textContent.trim()).toBe("Notify me")
    expect(decline.textContent.trim()).toBe("Not now")
    ask.click()
    decline.click()

    expect(onAsk).toHaveBeenCalledOnce()
    expect(onDecline).toHaveBeenCalledOnce()
    container.remove()
  })

  it("shows nothing once closed", () => {
    const container = show({ isOpen: false, message: "Turn on?" })

    expect(container.textContent.trim()).toBe("")
    container.remove()
  })
})
