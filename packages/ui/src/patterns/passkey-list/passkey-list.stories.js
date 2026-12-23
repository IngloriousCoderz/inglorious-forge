import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { PasskeyList } from "."

const PASSKEYS = [
  { id: "a1", name: "iCloud Keychain", createdAt: "2026-11-03T10:00:00Z" },
  { id: "b2", createdAt: "2026-12-20T18:30:00Z" },
]

export default {
  title: "Patterns/PasskeyList",
  tags: ["autodocs"],
  render: createRender(PasskeyList),
  argTypes: {
    title: { control: "text" },
    hint: { control: "text" },
    isAdded: { control: "boolean" },
    isDisabled: { control: "boolean" },
  },
  args: { onAdd: fn(), onRemove: fn() },
  parameters: {
    docs: {
      description: {
        component:
          "An account's passkeys, each removable, and a button that adds one from this device. The app adds and removes them with whatever backend keeps them.",
      },
    },
  },
}

export const Default = {
  args: {
    title: "Passkeys",
    hint: "Sign in with your face, your fingerprint or your device's PIN.",
    passkeys: PASSKEYS,
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByText("iCloud Keychain")).toBeVisible()
    await expect(canvas.getByText("Passkey")).toBeVisible()

    await userEvent.click(canvas.getAllByRole("button", { name: "Remove" })[0])
    await expect(args.onRemove).toHaveBeenCalledWith("a1")

    await userEvent.click(canvas.getByRole("button", { name: "Add a passkey" }))
    await expect(args.onAdd).toHaveBeenCalled()
  },
}

export const Empty = {
  args: { title: "Passkeys", passkeys: [] },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No passkeys yet")).toBeVisible()
  },
}

/** Once added, the news takes the button's place: a device keeps one passkey per account. */
export const JustAdded = {
  args: { title: "Passkeys", passkeys: PASSKEYS, isAdded: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Passkey added")).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: "Add a passkey" }),
    ).toBeNull()
  },
}

export const Busy = {
  args: { title: "Passkeys", passkeys: PASSKEYS, isDisabled: true },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) {
      await expect(button).toBeDisabled()
    }
  },
}

export const Localized = {
  args: {
    title: "Passkey",
    hint: "Accedi con il volto, l'impronta o il PIN del dispositivo.",
    passkeys: PASSKEYS,
    emptyText: "Nessuna passkey",
    defaultName: "Passkey",
    formatCreated: (date) =>
      `Aggiunta il ${new Intl.DateTimeFormat("it", { dateStyle: "medium" }).format(date)}`,
    removeLabel: "Rimuovi",
    addLabel: "Aggiungi una passkey",
    addedText: "Passkey aggiunta",
  },
}
