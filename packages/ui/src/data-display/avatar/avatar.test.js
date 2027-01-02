import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { Avatar } from "."

describe("avatar", () => {
  it("renders initials", () => {
    const props = { id: "av", initials: "AB", color: "primary" }
    const container = document.createElement("div")

    render(Avatar.render(props), container)

    expect(container.querySelector(".iw-avatar").textContent.trim()).toBe("AB")
    expect(
      container
        .querySelector(".iw-avatar")
        .classList.contains("iw-avatar-color-primary"),
    ).toBe(true)
  })

  it("removes its picture from an ×, which initials don't have", () => {
    const onRemove = vi.fn()
    const container = document.createElement("div")
    const props = { name: "Ada", onRemove, removeLabel: "Remove photo" }

    render(Avatar.render(props), container)
    expect(container.querySelector("button")).toBeNull()

    render(Avatar.render({ ...props, src: "/avatar.png" }), container)
    const button = container.querySelector("button")
    expect(button.getAttribute("aria-label")).toBe("Remove photo")
    button.click()
    expect(onRemove).toHaveBeenCalledOnce()
  })

  it("names the initials with alt, and hides them with an empty alt", () => {
    const container = document.createElement("div")

    render(Avatar.render({ initials: "AG", alt: "Ada Grace" }), container)
    const named = container.querySelector(".iw-avatar")
    expect(named.getAttribute("role")).toBe("img")
    expect(named.getAttribute("aria-label")).toBe("Ada Grace")

    render(Avatar.render({ initials: "AG", alt: "" }), container)
    const hidden = container.querySelector(".iw-avatar")
    expect(hidden.getAttribute("aria-hidden")).toBe("true")
    expect(hidden.hasAttribute("role")).toBe(false)
  })

  it("renders image with alt and applies size/shape classes", () => {
    let isClicked = false
    const props = {
      id: "av",
      src: "/avatar.png",
      alt: "Profile",
      size: "lg",
      shape: "square",
      onClick: () => (isClicked = true),
    }
    const container = document.createElement("div")

    render(Avatar.render(props), container)

    const root = container.querySelector(".iw-avatar")
    const img = container.querySelector(".iw-avatar-img")
    expect(root.classList.contains("iw-avatar-lg")).toBe(true)
    expect(root.classList.contains("iw-avatar-square")).toBe(true)
    expect(img.getAttribute("alt")).toBe("Profile")
    root.click()
    expect(isClicked).toBe(true)
  })

  it("applies custom background and text colors", () => {
    const props = {
      id: "av",
      initials: "CD",
      backgroundColor: "rgb(15, 23, 42)",
      textColor: "rgb(248, 250, 252)",
    }
    const container = document.createElement("div")

    render(Avatar.render(props), container)

    const root = container.querySelector(".iw-avatar")
    expect(root.style.background).toBe("rgb(15, 23, 42)")
    expect(root.style.color).toBe("rgb(248, 250, 252)")
  })

  it("derives a deterministic color for auto", () => {
    const props = { id: "av", initials: "Auto", color: "auto" }
    const container = document.createElement("div")

    render(Avatar.render(props), container)

    const root = container.querySelector(".iw-avatar")
    expect(root.getAttribute("style")).toContain("background:oklch(")
  })

  it("takes the initials and its name from the person's name", () => {
    const container = document.createElement("div")

    render(Avatar.render({ name: "  ada   king lovelace " }), container)
    const root = container.querySelector(".iw-avatar")
    expect(root.textContent.trim()).toBe("AL")
    expect(root.getAttribute("aria-label")).toBe("  ada   king lovelace ")

    render(Avatar.render({ name: "Émile", alt: "" }), container)
    expect(container.querySelector(".iw-avatar").textContent.trim()).toBe("É")
    expect(
      container.querySelector(".iw-avatar").getAttribute("aria-hidden"),
    ).toBe("true")
  })
})
