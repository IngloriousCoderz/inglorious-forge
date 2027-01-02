---
name: ui-best-practices
description: Prop naming and semantics for @inglorious/ui components.
---

# UI Best Practices

## Reuse before writing

- In an app, every piece of interface starts from a component: text (`Typography`), links (`Link`), surfaces (`Card`, `Paper`), figures (`Stat`), lists, statuses, layout. Read the list of exports in `@inglorious/ui` before writing markup or CSS for one.
- Nearly right? In this order: its props, its `--iw-*` variables, the theme, then `{ ...Component, renderX() {} }` to change one part. Not a copy, and not a hand-written lookalike.
- Missing something any app would want? Add it to the library rather than working around it in the app.
- By hand only what no component covers: say which ones you looked at.

## Layout in apps

- Lay things out with `Flex` and `Grid`, not a `<div>` with a class and `display: flex|grid` in the app's CSS: `Flex.render({ direction: "column", gap: "md", children })`, `element: "section"` for the tag.
- Set gap, alignment, padding and overflow through props: their classes beat a single app class. `className` is for what has no prop: width, margin, colors, `text-align`.
- A layout that comes back in several screens is an app component built on `Flex` (`Page`, `Actions`), not a shared CSS class.
- A submitting form keeps its `<form @submit>`, with a `Flex` inside.
- Hand-written flex/grid is for what the props can't say: `body`/`#root`, `flex: 1` or `align-self` on a child, media or container queries, areas, a component's own internals. Without `@inglorious/ui`, plain CSS.

## Components

- Booleans are `isX`/`hasX`/`canX`; DOM booleans map in the template (`isDisabled` → `disabled`). No bare adjectives (`square`, `compact`, `ghost`) unless they are string variants.
- Corners: `radius="none|sm|md|lg|full"`, never `isSquare`.
- Several shapes: a `shape` enum (`square|rectangle|circle|pill`). Outlines: `border`/`ring` props.
- Layout components (`container`, `flex`, `grid`, `stack`) take `padding="none|sm|md|lg"` with a responsive default; no `gutterless` flags.
- Layout wrappers take an `element` prop for the tag; single-tag components keep theirs (`list` is a `ul`).
- Props map to token classes in the template: `radius="none"` → `iw-*-radius-none`.
