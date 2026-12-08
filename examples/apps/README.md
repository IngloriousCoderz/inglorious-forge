# Example apps index

This folder contains small demo apps that showcase features of the Inglorious Forge packages. Each demo has a short README and Vite-based dev workflow.

Available demos:

- [react-todomvc](./react-todomvc/README.md) — React TodoMVC demo
- [react-todomvc-cs](./react-todomvc-cs/README.md) — React TodoMVC + json-server demo
- [react-todomvc-rt](./react-todomvc-rt/README.md) — React TodoMVC + runtime/mock-api demo
- [react-todomvc-rtk](./react-todomvc-rtk/README.md) — React TodoMVC using RTK slices via Inglorious migration adapters
- [react-todomvc-ts](./react-todomvc-ts/README.md) — React TodoMVC in TypeScript
- [web-audio](./web-audio/README.md) — `AudioPlayer` demo: URLs, downloads, local files, blocked playback, the lock screen
- [web-form](./web-form/README.md) — form type demo (validation, arrays, field helpers)
- [ui-virtualized-list](./ui-virtualized-list/README.md) — virtualized list demo (extends `virtualList` and uses `renderItem`)
- [ui-data-grid](./ui-data-grid/README.md) — data grid demo (sorting, filtering, pagination)
- [web-logo](./web-logo/README.md) — interactive logo manipulation
- [web-motion](./web-motion/README.md) — motion lifecycle demo using `@inglorious/motion`
- [web-router](./web-router/README.md) — router demo (entity based client-side routing)
- [ui-combobox](./ui-combobox/README.md) — combobox demo (single selection, multi, remote options)
- [ui-view-transitions](./ui-view-transitions/README.md) — directional page transitions with `withTransitions`
- [ui-mobile](./ui-mobile/README.md) — mobile features to try on a phone: pull to refresh, sheets, keyboard, haptics, stacked pages
- [web-todomvc](./web-todomvc/README.md) — TodoMVC client-only demo with `@inglorious/web` (start here!)
- [web-todomvc](./web-todomvc-ace/README.md) — TodoMVC client-only demo with the `autoCreateEntities` flag on
- [web-todomvc-cs](./web-todomvc-cs/README.md) — TodoMVC client-server demo with `@inglorious/web` and json-server
- [web-todomvc-jsx](./web-todomvc-jsx/README.md) — TodoMVC client-only demo in JSX with `@inglorious/web`
- [web-todomvc-ts](./web-todomvc-ts/README.md) — TodoMVC client-only demo in TypeScript with `@inglorious/web`
- [web-todomvc-tsx](./web-todomvc-tsx/README.md) — TodoMVC client-only demo in TSX with `@inglorious/web`
- [web-components](./web-components/README.md) — web component preservation demo (Material Web, Shoelace)
- [web-components-ssx](./web-components-ssx/README.md) — Material Web components with SSX (SSR support)
- [web-openui-chat](./web-openui-chat/README.md) — a chat whose answers are interfaces, rendered from a local model's OpenUI Lang
- [web-nextgen-pos](./web-nextgen-pos/README.md) — Craig Larman's NextGen POS, showing GRASP and GoF patterns as functional idioms

Quick start (from repo root):

```bash
cd examples/apps/<demo-name>
pnpm install
pnpm dev
```

For client-server demos, start the API server in another terminal:

```bash
pnpm api
```

Open the provided README inside each demo for more details.
