import chat from "@iconify-icons/material-symbols/chat-outline"
import shipping from "@iconify-icons/material-symbols/local-shipping-outline"
import star from "@iconify-icons/material-symbols/star-outline"
import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { NotificationList } from "."

const ITEMS = [
  {
    id: "n1",
    icon: chat,
    title: "Ada replied to your message",
    time: "2026-12-22T10:00:00Z",
    isRead: false,
  },
  {
    id: "n2",
    icon: shipping,
    title: "Your order shipped",
    time: "2026-12-21T16:30:00Z",
    isRead: false,
  },
  {
    id: "n3",
    icon: star,
    title: "Grace left you a review",
    time: "2026-12-18T09:15:00Z",
    isRead: true,
  },
]

export default {
  title: "Patterns/NotificationList",
  tags: ["autodocs"],
  render: createRender(NotificationList),
  argTypes: {
    emptyText: { control: "text" },
    markAllLabel: { control: "text" },
    isDisabled: { control: "boolean" },
  },
  args: { items: ITEMS, onOpen: fn(), onMarkAllRead: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "An inbox: each notification with its icon, what happened, when, and a dot while unread. Where they come from and what opening one does is the app's.",
      },
    },
  },
}

export const Default = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /Your order shipped/ }),
    )
    await expect(args.onOpen).toHaveBeenCalledWith("n2")
    await userEvent.click(
      canvas.getByRole("button", { name: "Mark all as read" }),
    )
    await expect(args.onMarkAllRead).toHaveBeenCalled()
  },
}

export const AllRead = {
  args: { items: ITEMS.map((item) => ({ ...item, isRead: true })) },
  play: async ({ canvas }) => {
    await expect(
      canvas.queryByRole("button", { name: "Mark all as read" }),
    ).toBeNull()
  },
}

export const Empty = {
  args: { items: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No notifications")).toBeVisible()
  },
}

export const Localized = {
  args: {
    markAllLabel: "Segna tutte come lette",
    unreadLabel: "Da leggere",
    items: [
      { ...ITEMS[0], title: "Ada ha risposto al tuo messaggio" },
      { ...ITEMS[2], title: "Grace ti ha lasciato una recensione" },
    ],
  },
}
