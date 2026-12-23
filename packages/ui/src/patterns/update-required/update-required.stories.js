import systemUpdate from "@iconify-icons/material-symbols/system-update-outline"
import { expect, fn } from "storybook/test"

import { Icon } from "../../data-display/icon/index.js"
import { createRender } from "../../stories/notify-story.js"
import { UpdateRequired } from "."

export default {
  title: "Patterns/UpdateRequired",
  tags: ["autodocs"],
  render: createRender(UpdateRequired),
  argTypes: {
    title: { control: "text" },
    message: { control: "text" },
    updateLabel: { control: "text" },
  },
  args: {
    logo: Icon.render({ icon: systemUpdate, size: "2xl" }),
    onUpdate: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The page that stands in for an app too old to keep running, with a button that updates it. Which versions are too old is the app's.",
      },
    },
  },
}

export const Default = {
  play: async ({ args, canvas, userEvent }) => {
    await expect(
      canvas.getByRole("heading", { name: "Time to update" }),
    ).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Update" }))
    await expect(args.onUpdate).toHaveBeenCalled()
  },
}

/** Without a store page to open, it only says where to update from. */
export const WithoutStoreLink = {
  args: {
    message:
      "This version of the app is no longer supported. Update it from your app store to keep going.",
    onUpdate: undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull()
  },
}

export const Localized = {
  args: {
    title: "È ora di aggiornare",
    message:
      "Questa versione dell'app non è più supportata. Aggiornala per continuare.",
    updateLabel: "Aggiorna",
  },
}
