import { html } from "@inglorious/web"

import { createRender } from "../../stories/notify-story.js"
import { Button } from "."

export default {
  title: "Controls/Button",
  tags: ["autodocs"],
  render: createRender(Button),
  argTypes: {
    children: {
      control: "text",
      description: "Content displayed inside the button.",
    },
    variant: {
      control: "select",
      options: ["default", "outline", "ghost"],
      description: "Visual style variant.",
    },
    color: {
      control: "select",
      options: [
        "default",
        "primary",
        "secondary",
        "success",
        "warning",
        "error",
        "info",
        "contrast",
      ],
      description:
        "Semantic color intent. `contrast` is black on a light theme and white on a dark one, as Sign in with Apple asks.",
    },
    size: {
      control: "select",
      options: ["xs", "sm", "md", "lg"],
      description: "Size scale for paddings and font-size.",
    },
    shape: {
      control: "select",
      options: ["rectangle", "pill", "round", "square"],
      description: "Button shape profile.",
    },
    isDisabled: {
      control: "boolean",
      description: "Disables interaction and click notifications.",
    },
    isPressed: {
      control: "boolean",
      description: "Keeps the button in an active state.",
    },
    isFullWidth: {
      control: "boolean",
      description: "Expands button width to 100% of its container.",
    },
    type: {
      control: "select",
      options: ["button", "submit", "reset", "menu"],
      description: "Native HTML button type attribute.",
    },
    href: {
      control: "text",
      description: "Renders a link styled as a button.",
    },
    accept: {
      control: "text",
      description: "File types the picker offers (with `onFileSelect`).",
    },
    isMultiple: {
      control: "boolean",
      description: "Lets the picker select more than one file.",
    },
    onClick: { action: "onClick" },
    onFileSelect: {
      action: "onFileSelect",
      description: "Turns the button into a file picker.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Action control with theme-aware variants, sizes, and semantic colors.",
      },
    },
    actions: {
      handles: ["click"],
    },
  },
}

export const Default = {}
Default.args = {
  children: "Button",
  variant: "default",
  size: "md",
  shape: "rectangle",
  isDisabled: false,
  isFullWidth: false,
}

export const Outline = {}
Outline.args = {
  ...Default.args,
  variant: "outline",
}

export const Ghost = {}
Ghost.args = {
  ...Default.args,
  variant: "ghost",
}

export const ExtraSmall = {}
ExtraSmall.args = {
  ...Default.args,
  size: "xs",
}

export const Small = {}
Small.args = {
  ...Default.args,
  size: "sm",
}

export const Large = {}
Large.args = {
  ...Default.args,
  size: "lg",
}

export const Primary = {}
Primary.args = {
  ...Default.args,
  color: "primary",
}

export const Secondary = {}
Secondary.args = {
  ...Default.args,
  color: "secondary",
}

export const Success = {}
Success.args = {
  ...Default.args,
  color: "success",
}

export const Contrast = {}
Contrast.args = {
  ...Default.args,
  color: "contrast",
}

export const Disabled = {}
Disabled.args = {
  ...Default.args,
  isDisabled: true,
}

export const Pressed = {}
Pressed.args = {
  ...Default.args,
  isPressed: true,
}

export const FullWidth = {}
FullWidth.args = {
  ...Default.args,
  children: "Full Width Button",
  isFullWidth: true,
}

export const Round = {}
Round.args = {
  ...Default.args,
  shape: "round",
  children: "＋",
}

export const FilePicker = {}
FilePicker.args = {
  ...Default.args,
  children: "Change photo",
  variant: "outline",
  shape: "pill",
  accept: "image/jpeg,image/png,image/webp",
  onFileSelect: () => {},
}

export const Link = {}
Link.args = {
  ...Default.args,
  children: "Open events",
  color: "primary",
  href: "#events",
}

export const CustomContent = {}
CustomContent.args = {
  ...Default.args,
  children: html`<span style="display: inline-flex; gap: 0.25rem;"
    ><strong>Save</strong><span>⌘S</span></span
  >`,
}
