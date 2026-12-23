import { expect } from "storybook/test"

import { createRender } from "../../stories/notify-story.js"
import { DescriptionList } from "."

const ITEMS = [
  { label: "Email", value: "ada@example.com" },
  { label: "City", value: "Turin" },
  { label: "Phone", value: "" },
  {
    label: "Website",
    value: "ada.example.com",
    href: "https://ada.example.com",
    isExternal: true,
  },
]

export default {
  title: "Data Display/DescriptionList",
  tags: ["autodocs"],
  render: createRender(DescriptionList),
  argTypes: { emptyValue: { control: "text" } },
  args: { items: ITEMS },
  parameters: {
    docs: {
      description: {
        component:
          "Labels and their values, such as a profile's details, in a `<dl>`. A value with `href` is a link; an empty one shows `emptyValue`.",
      },
    },
  },
}

export const Default = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("link", { name: "ada.example.com" }),
    ).toHaveAttribute("target", "_blank")
    await expect(canvas.getByText("—")).toBeVisible()
  },
}

export const Localized = {
  args: {
    emptyValue: "Non indicato",
    items: [
      { label: "Email", value: "ada@example.com" },
      { label: "Città", value: "Torino" },
      { label: "Telefono", value: "" },
    ],
  },
}
