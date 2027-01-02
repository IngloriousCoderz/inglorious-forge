import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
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
      { id: "mention", label: "Someone mentions you" },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    kinds: [
      { id: "shipped", label: "Order shipped" },
      { id: "delivered", label: "Order delivered" },
    ],
  },
]

export default {
  title: "Patterns/NotificationPreferences",
  tags: ["autodocs"],
  render: createRender(NotificationPreferences),
  argTypes: {
    title: { control: "text" },
    hint: { control: "text" },
    hasAllRow: { control: "boolean" },
    isDisabled: { control: "boolean" },
  },
  args: {
    title: "Notifications",
    hint: "Choose what reaches you, and where.",
    channels: CHANNELS,
    groups: GROUPS,
    muted: { email: ["mention"], push: [] },
    onChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          'Which notifications arrive on which channel: a row for each kind, in groups, and a column for each channel. The app keeps the muted kinds of each channel, `"all"` for the whole channel, and changes them in `onChange`.',
      },
    },
  },
}

export const Default = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "Someone mentions you: Email" }),
    ).not.toBeChecked()
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "Order shipped: Push" }),
    )
    await expect(args.onChange).toHaveBeenCalledWith({
      channel: "push",
      kind: "shipped",
      isOn: false,
    })
  },
}

/** A channel muted for all keeps its kinds off until it is back on. */
export const ChannelMuted = {
  args: { muted: { email: [], push: ["all"] } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "New message: Push" }),
    ).toBeDisabled()
    await expect(
      canvas.getByRole("checkbox", { name: "All notifications: Push" }),
    ).toBeEnabled()
  },
}

/** A kind that only some channels carry has no checkbox on the others. */
export const KindsByChannel = {
  args: {
    groups: [
      {
        id: "kinds",
        kinds: [
          { id: "digest", label: "Weekly digest", channels: ["email"] },
          { id: "message", label: "New message", channels: ["push"] },
          { id: "mention", label: "Someone mentions you" },
        ],
      },
    ],
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("checkbox", { name: "Weekly digest: Email" }),
    ).toBeVisible()
    await expect(
      canvas.queryByRole("checkbox", { name: "Weekly digest: Push" }),
    ).toBeNull()
  },
}

export const WithoutAllRow = {
  args: { hasAllRow: false },
}

export const Saving = {
  args: { isDisabled: true },
  play: async ({ canvas }) => {
    for (const box of canvas.getAllByRole("checkbox")) {
      await expect(box).toBeDisabled()
    }
  },
}

export const Localized = {
  args: {
    title: "Notifiche",
    hint: "Scegli cosa ti arriva, e dove.",
    allLabel: "Tutte le notifiche",
    kindsLabel: "Notifica",
    channels: [
      { id: "email", label: "Email" },
      { id: "push", label: "Push" },
    ],
    groups: [
      {
        id: "messages",
        label: "Messaggi",
        kinds: [{ id: "message", label: "Nuovo messaggio" }],
      },
    ],
  },
}
