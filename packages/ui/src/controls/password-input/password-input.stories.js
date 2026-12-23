import { expect, fn } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { PasswordInput } from "."

export default {
  title: "Controls/PasswordInput",
  tags: ["autodocs"],
  render: createRender(PasswordInput),
  argTypes: {
    label: { control: "text" },
    toggleLabel: { control: "text" },
    error: { control: "text" },
    isVisible: { control: "boolean" },
    isDisabled: { control: "boolean" },
  },
  args: {
    id: "password",
    label: "Password",
    value: "correct horse",
    autocomplete: "current-password",
    isFullWidth: true,
    onVisibilityToggle: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "An Input for a password, with a button that shows it as text. The app keeps `isVisible` and flips it in `onVisibilityToggle`.",
      },
    },
  },
}

export const Hidden = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password",
    )
    await userEvent.click(canvas.getByRole("button", { name: "Show password" }))
    await expect(args.onVisibilityToggle).toHaveBeenCalledWith(true)
  },
}

export const Visible = {
  args: { isVisible: true },
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByLabelText("Password")).toHaveAttribute(
      "type",
      "text",
    )
    const toggle = canvas.getByRole("button", { name: "Show password" })
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await userEvent.click(toggle)
    await expect(args.onVisibilityToggle).toHaveBeenCalledWith(false)
  },
}

export const WithError = {
  args: { value: "short", error: "At least 8 characters" },
}

export const Disabled = {
  args: { isDisabled: true },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: "Show password" }),
    ).toBeDisabled()
  },
}

/** Without `onVisibilityToggle`, the password stays hidden. */
export const WithoutToggle = {
  args: { onVisibilityToggle: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull()
  },
}

export const Localized = {
  args: { label: "Password", toggleLabel: "Mostra la password" },
}
