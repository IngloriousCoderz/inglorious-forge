import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { NotificationPreferences } from "."

const CHANNELS = [
  { id: "email", label: "Email" },
  { id: "push", label: "Push" },
]
const GROUPS = [
  { id: "news", kinds: [{ id: "digest", label: "Weekly digest" }] },
  {
    id: "messages",
    label: "Messages",
    kinds: [
      { id: "message", label: "New message" },
      { id: "mention", label: "Mention" },
    ],
  },
]

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(
    NotificationPreferences.render({
      title: "Notifications",
      channels: CHANNELS,
      groups: GROUPS,
      ...props,
    }),
    container,
  )
  return container
}

function checkbox(container, name) {
  return container.querySelector(`input[aria-label="${name}"]`)
}

describe("notification preferences", () => {
  it("is a table of kinds by channels, with a row for all", () => {
    const container = show({ muted: { email: ["mention"] } })

    const heads = [...container.querySelectorAll("thead th")].map((head) =>
      head.textContent.trim(),
    )
    expect(heads).toEqual(["Notification", "Email", "Push"])
    expect(
      container.querySelector(".iw-notification-preferences-group").textContent,
    ).toContain("Messages")
    expect(checkbox(container, "All notifications: Email").checked).toBe(true)
    expect(checkbox(container, "Mention: Email").checked).toBe(false)
    expect(checkbox(container, "Mention: Push").checked).toBe(true)
    container.remove()
  })

  it("keeps a channel muted for all off, its kinds included", () => {
    const container = show({ muted: { push: ["all"] } })

    expect(checkbox(container, "All notifications: Push").checked).toBe(false)
    expect(checkbox(container, "All notifications: Push").disabled).toBe(false)
    expect(checkbox(container, "New message: Push").checked).toBe(false)
    expect(checkbox(container, "New message: Push").disabled).toBe(true)
    expect(checkbox(container, "New message: Email").checked).toBe(true)
    container.remove()
  })

  it("tells which channel and kind changed", () => {
    const onChange = vi.fn()
    const container = show({ onChange })

    checkbox(container, "Weekly digest: Push").click()
    checkbox(container, "All notifications: Email").click()

    expect(onChange.mock.calls).toEqual([
      [{ channel: "push", kind: "digest", isOn: false }],
      [{ channel: "email", kind: "all", isOn: false }],
    ])
    container.remove()
  })

  it("has no checkbox where a kind never arrives", () => {
    const container = show({
      groups: [
        {
          id: "news",
          kinds: [
            { id: "digest", label: "Weekly digest", channels: ["email"] },
          ],
        },
      ],
    })

    expect(checkbox(container, "Weekly digest: Email").checked).toBe(true)
    expect(checkbox(container, "Weekly digest: Push")).toBeNull()
    expect(container.querySelectorAll("tbody:last-child td")).toHaveLength(2)
    container.remove()
  })

  it("leaves the row for all out on request", () => {
    const container = show({ hasAllRow: false })

    expect(checkbox(container, "All notifications: Email")).toBeNull()
    container.remove()
  })
})
