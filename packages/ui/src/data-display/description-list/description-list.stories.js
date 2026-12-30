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
  argTypes: {
    emptyValue: { control: "text" },
    isWrapping: { control: "boolean" },
  },
  args: { items: ITEMS },
  parameters: {
    docs: {
      description: {
        component:
          "Labels and their values, such as a profile's details, in a `<dl>`. A value with `href` is a link; an empty one shows `emptyValue`. Long values are cut to one line, unless `isWrapping`.",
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

export const Wrapping = {
  args: {
    isWrapping: true,
    items: [
      { label: "City", value: "Turin" },
      {
        label: "Notes",
        value:
          "Prefers to be called in the morning, and to have anything longer than a few lines in writing, a day ahead of the meeting where it is discussed.",
      },
    ],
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
