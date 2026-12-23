import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { PromptBar } from "."

export default {
  title: "Patterns/PromptBar",
  tags: ["autodocs"],
  render: createRender(PromptBar),
  argTypes: {
    message: { control: "text" },
    askLabel: { control: "text" },
    declineLabel: { control: "text" },
    isOpen: { control: "boolean" },
    position: {
      control: "select",
      options: [
        "bottom-left",
        "bottom-center",
        "bottom-right",
        "top-left",
        "top-center",
        "top-right",
      ],
    },
  },
  args: {
    message: "Turn on notifications for new messages?",
    onAsk: fn(),
    onDecline: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "A question in a Snackbar, such as whether to turn on push notifications, with an answer that agrees and one that declines. It doesn't block the page.",
      },
    },
  },
}

export const Default = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Allow" }))
    await expect(args.onAsk).toHaveBeenCalled()
    await userEvent.click(canvas.getByRole("button", { name: "Not now" }))
    await expect(args.onDecline).toHaveBeenCalled()
  },
}

export const Top = {
  args: { position: "top-center" },
}

export const Closed = {
  args: { isOpen: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull()
  },
}

export const Localized = {
  args: {
    message: "Vuoi le notifiche per i nuovi messaggi?",
    askLabel: "Avvisami",
    declineLabel: "Non ora",
  },
}
