import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { PasskeyList } from "."

const PASSKEYS = [
  { id: "a1", name: "Laptop", createdAt: "2026-11-03T10:00:00Z" },
  { id: "b2", createdAt: "2026-12-20T18:30:00Z" },
]

function show(props) {
  const container = document.createElement("div")
  render(PasskeyList.render(props), container)
  return container
}

const buttons = (container) =>
  [...container.querySelectorAll("button")].map((button) =>
    button.textContent.trim(),
  )

describe("passkey list", () => {
  it("lists each passkey with its name and when it was added", () => {
    const container = show({
      passkeys: PASSKEYS,
      formatCreated: (date) => `Added ${date.toISOString().slice(0, 10)}`,
    })

    const items = [...container.querySelectorAll(".iw-passkey-list-item")]
    expect(
      items.map((item) =>
        item.querySelector(".iw-passkey-list-name").textContent.trim(),
      ),
    ).toEqual(["Laptop", "Passkey"])
    expect(
      items.map((item) =>
        item.querySelector(".iw-passkey-list-date").textContent.trim(),
      ),
    ).toEqual(["Added 2026-11-03", "Added 2026-12-20"])
  })

  it("removes a passkey and adds one", () => {
    const onRemove = vi.fn()
    const onAdd = vi.fn()
    const container = show({ passkeys: PASSKEYS, onRemove, onAdd })

    const [removeFirst, , add] = container.querySelectorAll("button")
    removeFirst.click()
    add.click()

    expect(onRemove).toHaveBeenCalledWith("a1")
    expect(onAdd).toHaveBeenCalled()
  })

  it("says so without passkeys", () => {
    const container = show({ passkeys: [], emptyText: "None yet" })

    expect(
      container.querySelector(".iw-passkey-list-empty").textContent.trim(),
    ).toBe("None yet")
  })

  it("shows the news in place of the add button once added", () => {
    const container = show({ passkeys: PASSKEYS, isAdded: true, onAdd() {} })

    expect(buttons(container)).toEqual(["Remove", "Remove"])
    expect(container.textContent).toContain("Passkey added")
  })

  it("has no add button without onAdd", () => {
    expect(buttons(show({ passkeys: PASSKEYS }))).toEqual(["Remove", "Remove"])
  })

  it("disables its buttons while busy", () => {
    const container = show({ passkeys: PASSKEYS, isDisabled: true, onAdd() {} })

    expect(
      [...container.querySelectorAll("button")].every(
        (button) => button.disabled,
      ),
    ).toBe(true)
  })
})
