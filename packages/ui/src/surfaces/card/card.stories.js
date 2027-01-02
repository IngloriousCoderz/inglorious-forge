import { html } from "@inglorious/web"

import { createRender } from "../../stories/notify-story.js"
import { Card } from "."

export default {
  title: "Surfaces/Card",
  tags: ["autodocs"],
  render: createRender(Card),
  argTypes: {
    title: {
      control: "text",
      description: "Default header title.",
    },
    subtitle: {
      control: "text",
      description: "Default header subtitle.",
    },
    children: {
      control: "text",
      description: "Default body content.",
    },
    footer: {
      control: "text",
      description: "Footer region content.",
    },
    element: {
      control: "select",
      options: [
        "article",
        "section",
        "div",
        "main",
        "header",
        "footer",
        "nav",
        "aside",
      ],
      description: "Semantic element for the card root.",
    },
    headerPadding: {
      control: "select",
      options: ["none", "sm", "md", "lg", "xl"],
      description: "Header padding preset.",
    },
    bodyPadding: {
      control: "select",
      options: ["none", "sm", "md", "lg", "xl"],
      description: "Body padding preset.",
    },
    footerPadding: {
      control: "select",
      options: ["none", "sm", "md", "lg", "xl"],
      description: "Footer padding preset.",
    },
    variant: {
      control: "select",
      options: ["default", "sunk", "clear"],
      description:
        "The surface: raised, sunk into the page for content inside another surface, or clear.",
    },
    isHoverable: {
      control: "boolean",
      description: "Enable hover visual feedback.",
    },
    isClickable: {
      control: "boolean",
      description: "Marks the card as interactive and clickable.",
    },
    isFullWidth: {
      control: "boolean",
      description: "Expand to fill parent width.",
    },
    hasWideLink: {
      control: "boolean",
      description:
        "The link in the title answers everywhere on the card, except on its other controls.",
    },
    onClick: { action: "onClick" },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Composite surface with overridable `renderHeader`, `renderBody`, and `renderFooter` methods.",
      },
    },
  },
}

export const Default = {
  args: {
    title: "Card Title",
    subtitle: "This is a card subtitle",
    children: "Body content",
    element: "article",
    headerPadding: "md",
    bodyPadding: "md",
    footerPadding: "md",
  },
}

export const WithFooter = {
  args: {
    title: "Card with footer",
    children: "Body content",
    footer: html`<button class="iw-button iw-button-sm">Save</button>`,
  },
}

export const Sunk = {
  args: {
    title: "Sunk card",
    subtitle: "Content inside another surface",
    children: "Body content",
    variant: "sunk",
  },
}

export const Clear = {
  args: {
    title: "Clear card",
    subtitle: "Groups content with no surface of its own",
    children: "Body content",
    variant: "clear",
  },
}

export const Interactive = {
  args: {
    title: "Interactive Card",
    subtitle: "Hover and click enabled",
    children: "Clickable body",
    isHoverable: true,
    isClickable: true,
  },
}

export const WideLink = {
  args: {
    title: html`<a href="#group">Sunday investors</a>`,
    children: "A tap anywhere on the card opens its link.",
    hasWideLink: true,
  },
}
