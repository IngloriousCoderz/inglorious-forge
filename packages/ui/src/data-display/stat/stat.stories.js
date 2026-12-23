import { html } from "@inglorious/web"
import { expect, fn } from "storybook/test"

import { Flex } from "../../layout/flex/index.js"
import { createRender } from "../../stories/notify-story.js"
import { Stat } from "."

export default {
  title: "Data Display/Stat",
  tags: ["autodocs"],
  render: createRender(Stat),
  argTypes: {
    value: { control: "text" },
    label: { control: "text" },
  },
  args: { value: "12", label: "Orders" },
  parameters: {
    docs: {
      description: {
        component:
          "A figure with its label under it. With `onClick` it is a button, such as one that opens what it counts.",
      },
    },
  },
}

export const Default = {}

export const Clickable = {
  args: { onClick: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Orders/ }))
    await expect(args.onClick).toHaveBeenCalled()
  },
}

/** Side by side, they share the row. */
export const Row = {
  render: createRender({
    render: () =>
      Flex.render({
        direction: "row",
        gap: "sm",
        children: html`${Stat.render({ value: 4, label: "Open" })}
        ${Stat.render({ value: 9, label: "Closed" })}
        ${Stat.render({ value: 27, label: "Reviews" })}`,
      }),
  }),
}
