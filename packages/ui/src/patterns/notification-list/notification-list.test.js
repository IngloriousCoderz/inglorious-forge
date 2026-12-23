import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { NotificationList } from "."

const ITEMS = [
  {
    id: "n1",
    title: "Ada replied to you",
    time: "2026-12-22T10:00:00Z",
    isRead: false,
  },
  { id: "n2", title: "Your order shipped", isRead: true },
]

function show(props) {
  const container = document.createElement("div")
  document.body.append(container)
  render(NotificationList.render(props), container)
  return container
}

describe("notification list", () => {
  it("lists the notifications, the unread ones marked", () => {
    const container = show({ items: ITEMS, formatTime: () => "Yesterday" })

    const items = container.querySelectorAll(".iw-notification-list-item")
    expect(items).toHaveLength(2)
    expect(items[0].classList).toContain("iw-notification-list-item-unread")
    expect(items[0].textContent).toContain("Unread")
    expect(items[0].querySelector("time").textContent).toBe("Yesterday")
    expect(items[1].querySelector("time")).toBeNull()
    expect(items[1].textContent).not.toContain("Unread")
    container.remove()
  })

  it("opens one", () => {
    const onOpen = vi.fn()
    const container = show({ items: ITEMS, onOpen })

    container.querySelectorAll(".iw-notification-list-open")[1].click()

    expect(onOpen).toHaveBeenCalledWith("n2")
    container.remove()
  })

  it("marks all read while one is unread", () => {
    const onMarkAllRead = vi.fn()
    const unread = show({ items: ITEMS, onMarkAllRead })

    unread.querySelector(".iw-notification-list-mark-all").click()
    expect(onMarkAllRead).toHaveBeenCalledOnce()
    unread.remove()

    const read = show({
      items: ITEMS.map((item) => ({ ...item, isRead: true })),
      onMarkAllRead,
    })
    expect(read.querySelector(".iw-notification-list-mark-all")).toBeNull()
    read.remove()
  })

  it("says when there is nothing", () => {
    const container = show({ items: [], emptyText: "Nessuna notifica" })

    expect(container.textContent.trim()).toBe("Nessuna notifica")
    container.remove()
  })
})
