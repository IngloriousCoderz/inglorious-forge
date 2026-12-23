import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { isPopoverOpen } from "../../../vitest.setup.js"
import { ConsentBanner } from "."

const PROPS = {
  isOpen: true,
  title: "Your privacy",
  message: "May we count visits?",
}

describe("consent banner", () => {
  it("does not render when closed", () => {
    const container = document.createElement("div")

    render(ConsentBanner.render({ ...PROPS, isOpen: false }), container)

    expect(container.querySelector(".iw-consent-banner")).toBeNull()
  })

  it("shows as a manual popover", async () => {
    const container = document.createElement("div")
    document.body.append(container)

    render(ConsentBanner.render(PROPS), container)
    await Promise.resolve()

    const banner = container.querySelector(".iw-consent-banner")
    expect(banner.getAttribute("popover")).toBe("manual")
    expect(isPopoverOpen(banner)).toBe(true)
    container.remove()
  })

  it("is a non-modal dialog named by its title and described by its message", () => {
    const container = document.createElement("div")

    render(ConsentBanner.render({ ...PROPS, id: "consent" }), container)

    const banner = container.querySelector(".iw-consent-banner")
    expect(banner.getAttribute("role")).toBe("dialog")
    expect(banner.getAttribute("aria-modal")).toBe("false")
    expect(
      container
        .querySelector(`#${banner.getAttribute("aria-labelledby")}`)
        .textContent.trim(),
    ).toBe("Your privacy")
    expect(
      container
        .querySelector(`#${banner.getAttribute("aria-describedby")}`)
        .textContent.trim(),
    ).toBe("May we count visits?")
  })

  it("has no label reference without a title", () => {
    const container = document.createElement("div")

    render(ConsentBanner.render({ ...PROPS, title: undefined }), container)

    const banner = container.querySelector(".iw-consent-banner")
    expect(banner.hasAttribute("aria-labelledby")).toBe(false)
  })

  it("renders children under the message", () => {
    const container = document.createElement("div")

    render(
      ConsentBanner.render({ ...PROPS, children: "Currently rejected." }),
      container,
    )

    expect(
      container.querySelector(".iw-consent-banner-message").textContent,
    ).toContain("Currently rejected.")
  })

  it("styles accept and reject the same", () => {
    const container = document.createElement("div")

    render(ConsentBanner.render(PROPS), container)

    const [reject, accept] = container.querySelectorAll(
      ".iw-consent-banner-actions .iw-button",
    )
    expect(reject.textContent.trim()).toBe("Reject")
    expect(accept.textContent.trim()).toBe("Accept")
    expect(reject.className).toBe(accept.className)
  })

  it("calls onAccept and onReject", () => {
    const onAccept = vi.fn()
    const onReject = vi.fn()
    const container = document.createElement("div")

    render(ConsentBanner.render({ ...PROPS, onAccept, onReject }), container)
    const [reject, accept] = container.querySelectorAll(
      ".iw-consent-banner-actions .iw-button",
    )
    reject.click()
    accept.click()

    expect(onReject).toHaveBeenCalledOnce()
    expect(onAccept).toHaveBeenCalledOnce()
  })

  it("rejects when closed", () => {
    const onReject = vi.fn()
    const container = document.createElement("div")

    render(ConsentBanner.render({ ...PROPS, onReject }), container)
    container.querySelector(".iw-consent-banner-close").click()

    expect(onReject).toHaveBeenCalledOnce()
  })

  it("takes localized labels", () => {
    const container = document.createElement("div")

    render(
      ConsentBanner.render({
        ...PROPS,
        acceptLabel: "Accetta",
        rejectLabel: "Rifiuta",
        closeLabel: "Chiudi e rifiuta",
      }),
      container,
    )

    const labels = [
      ...container.querySelectorAll(".iw-consent-banner-actions .iw-button"),
    ].map((button) => button.textContent.trim())
    expect(labels).toEqual(["Rifiuta", "Accetta"])
    expect(
      container
        .querySelector(".iw-consent-banner-close")
        .getAttribute("aria-label"),
    ).toBe("Chiudi e rifiuta")
  })

  it("lets an override remove a piece", () => {
    const container = document.createElement("div")
    const NoClose = { ...ConsentBanner, renderClose: undefined }

    render(NoClose.render(PROPS), container)

    expect(container.querySelector(".iw-consent-banner-close")).toBeNull()
  })

  it("positions itself", () => {
    const container = document.createElement("div")

    render(
      ConsentBanner.render({ ...PROPS, position: "bottom-left" }),
      container,
    )

    expect(
      container.querySelector(".iw-consent-banner-bottom-left"),
    ).not.toBeNull()
  })
})
