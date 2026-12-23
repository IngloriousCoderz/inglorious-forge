import apple from "@iconify-icons/fa7-brands/apple"
import github from "@iconify-icons/fa7-brands/github"
import google from "@iconify-icons/fa7-brands/google"
import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { ConnectedAccounts } from "."

const ACCOUNTS = [
  {
    id: "google",
    label: "Google",
    icon: google,
    detail: "giada@example.com",
    isConnected: true,
  },
  { id: "apple", label: "Apple", icon: apple, isConnected: false },
  { id: "github", label: "GitHub", icon: github, isConnected: false },
]

export default {
  title: "Patterns/ConnectedAccounts",
  tags: ["autodocs"],
  render: createRender(ConnectedAccounts),
  argTypes: {
    title: { control: "text" },
    isDisabled: { control: "boolean" },
  },
  args: { onConnect: fn(), onDisconnect: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "The outside accounts a person signs in with, each a switch that is on while connected. The app decides what connecting means, so it fits any sign-in backend.",
      },
    },
  },
}

export const Default = {
  args: { title: "Connected accounts", accounts: ACCOUNTS },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("switch", { name: /Apple/ }))
    await expect(args.onConnect).toHaveBeenCalledWith("apple")

    await userEvent.click(canvas.getByRole("switch", { name: /Google/ }))
    await expect(args.onDisconnect).toHaveBeenCalledWith("google")
  },
}

export const NoneConnected = {
  args: {
    title: "Connected accounts",
    accounts: ACCOUNTS.map((account) => ({
      ...account,
      detail: undefined,
      isConnected: false,
    })),
  },
  play: async ({ canvas }) => {
    for (const toggle of canvas.getAllByRole("switch")) {
      await expect(toggle).not.toBeChecked()
    }
  },
}

/** The only way left to sign in can't be disconnected. */
export const LastWayIn = {
  args: {
    title: "Connected accounts",
    accounts: ACCOUNTS.map((account) =>
      account.isConnected ? { ...account, isDisabled: true } : account,
    ),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("switch", { name: /Google/ })).toBeDisabled()
    await expect(canvas.getByRole("switch", { name: /Apple/ })).toBeEnabled()
  },
}

export const Busy = {
  args: { title: "Connected accounts", accounts: ACCOUNTS, isDisabled: true },
  play: async ({ canvas }) => {
    for (const toggle of canvas.getAllByRole("switch")) {
      await expect(toggle).toBeDisabled()
    }
  },
}

export const Localized = {
  args: {
    title: "Account collegati",
    accounts: ACCOUNTS,
  },
}
