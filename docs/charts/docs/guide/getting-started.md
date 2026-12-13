---
title: Getting Started
description: Install and render your first chart.
---

# Getting Started

## Install

```bash
pnpm add @inglorious/store @inglorious/charts @inglorious/web
```

## Agent skills

Using a coding agent, such as Claude Code, Codex, Cursor or Gemini? Teach it the charts' API:

```bash
pnpm dlx skills add https://inglorious.dev --skill charts
```

See [all the skills](https://inglorious.dev/create-app/features/skills.html).

## Register chart types

```js
import { createStore } from "@inglorious/store"
import { Chart } from "@inglorious/charts"

export const store = createStore({
  types: {
    Line: Chart,
    Area: Chart,
    Bar: Chart,
    Pie: Chart,
    Donut: Chart,
  },
  entities: {
    sales: {
      type: "Line",
      data: [
        { name: "Jan", value: 100 },
        { name: "Feb", value: 160 },
        { name: "Mar", value: 120 },
      ],
      width: 800,
      height: 400,
      hasGrid: true,
      hasTooltip: true,
    },
  },
})
```

## Render a config-first chart

```js
import { html } from "@inglorious/web"

export const app = {
  render(api) {
    return html`${api.render("sales")}`
  },
}
```

## Add base styles

```js
import "@inglorious/charts/base.css"
import "@inglorious/charts/theme.css"
```
