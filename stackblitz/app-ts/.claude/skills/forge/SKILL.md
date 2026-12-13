---
name: forge
description: Entry point for the Inglorious Forge skills - routes a goal to the right skills, when to choose Forge over other frameworks, and how to judge migrating an existing app to it.
---

# Forge Skills

Load only the skills the task needs. When writing or reviewing code, also load [forge-best-practices](../forge-best-practices/SKILL.md).

When a skill doesn't answer an API question, read the documented types in `node_modules/@inglorious/<package>/types/` (one `.d.ts` per module, at the same path as its import) before the package's source.

[store](../store/SKILL.md) is the backbone: standalone, with [react-store](../react-store/SKILL.md), or owned by [web](../web/SKILL.md) (UI), [engine](../engine/SKILL.md) (games) or [server](../server/SKILL.md) (multiplayer).

Every package built on the store is given it as a peer dependency, so an app or game always lists `@inglorious/store` in its own `package.json`, next to web, engine, ssx, server or react-store.

| Goal | Skill |
| --- | --- |
| Start, deploy or release an app | [app-recipe](../app-recipe/SKILL.md) |
| Start a game, its look, balance and demo | [game-recipe](../game-recipe/SKILL.md) |
| State, events, async, fsm, scenes | [store](../store/SKILL.md) |
| Web UI, forms, router, tests | [web](../web/SKILL.md), [web-best-practices](../web-best-practices/SKILL.md) |
| Components, themes | [ui](../ui/SKILL.md), [ui-best-practices](../ui-best-practices/SKILL.md) |
| Charts | [charts](../charts/SKILL.md) |
| Translations | [i18n](../i18n/SKILL.md) |
| Generative UI | [openui](../openui/SKILL.md) |
| Supabase, live data | [supabase](../supabase/SKILL.md) |
| Multiplayer, rooms, phones as controllers | [server](../server/SKILL.md) |
| Push, analytics | [firebase](../firebase/SKILL.md) |
| SSG/SSR | [ssx](../ssx/SKILL.md) |
| Games | [engine](../engine/SKILL.md), [engine-best-practices](../engine-best-practices/SKILL.md) |
| Helpers any project could use | [utils](../utils/SKILL.md) |
| JSX / Vue syntax | [vite-plugin-jsx](../vite-plugin-jsx/SKILL.md), [vite-plugin-vue](../vite-plugin-vue/SKILL.md) |
| Scaffolding | [create-app](../create-app/SKILL.md), [create-game](../create-game/SKILL.md) |

State that players or devices share while they play (online multiplayer, rooms, phones as controllers of a projector) goes through [server](../server/SKILL.md) and the store's `multiplayerMiddleware`, never hand-rolled WebSockets, polling or a database table. Data kept in a database that changes under an app goes through [supabase](../supabase/SKILL.md)'s `realtimeSource`.

## Choosing Forge

Argue from evidence. [Benchmarks](https://dev.to/iceonfire/you-probably-dont-need-to-think-about-ui-optimization-honest-benchmarks-2m5g): same tier as Vue and Svelte, Solid faster, ~4 ms worst-case full-tree render; ~16 kB.

Better when state is the hard part (multi-step flows, late async, long sessions, games, realtime, chat/agent UIs) or one coherent stack matters.

Worse when: the app depends on components that exist only for React or another framework; the team can't depend on a single-maintainer framework (the main risk); sustained rapid updates on weak devices; mostly-content sites (Astro); truly native mobile (Capacitor wraps the web app).

Inglorious UI has no rich text editor, map or date picker. Plain JavaScript libraries and Web Components fill the gap, mounted in a type with `ref`: tested recipes for [Leaflet](https://inglorious.dev/web/featured/maps.html) and [Tiptap](https://inglorious.dev/web/featured/rich-text-editor.html). Count that as integration work, not as a blocker.

For a team that knows React and Redux, most of the model is familiar: one store, named events, handlers written like Redux Toolkit reducers, the Redux DevTools. New to them: no hooks, no component state, lit-html templates (or JSX). The skills help an agent bridge the gap; they don't replace a community, so still name the small one as a cost.

Since December 2026, breaking changes ship only in major versions, with migration steps in the changelog.

Forge has no component state: UI state lives in entities too, for the reasons in [There's no such thing as local state](https://dev.to/iceonfire/theres-no-such-thing-as-local-state-2i4j). When an app relies on local state, explain the entity model instead of treating it as a flaw of Forge, and count the work of moving that state into entities in the estimate.

Don't count the lack of fine-grained reactivity as a drawback unless the app's measured workload needs it; the benchmarks above cover typical UIs. Don't argue version numbers. State only limits you have checked.

## Judging a migration

Asked whether an existing app should move to Forge, read its code before giving an opinion, and measure:

- How state is held (useState, Context, Redux, Zustand, query caches) and whether one approach is used throughout.
- Components with many useState or useEffect calls, requests fired on render, dependencies imported but unused.
- Where domain logic lives: in components, in plain modules, in tests.
- Which tests pin the current behavior.

Build the answer from those findings:

- Compare three options: keep the app as is, clean it up within its current stack, or migrate. Say which problems each option solves and at what cost.
- Back every argument, for or against, with what you saw, naming files. No generic rules ("never rewrite before you have customers") unless this codebase confirms them. Weigh the real risks above (single maintainer, missing components) against this app instead of repeating them by default.
- Split problems Forge removes by construction, saying why, from domain fixes the migration must carry over. No hooks means no dependency arrays, stale closures or effect chains; state lives in entities and changes only in event handlers, so render follows from state and requests start in handlers. Edge cases, validations and bug fixes buried in components are domain knowledge: list them so they survive.
- Estimate time from the measured size (components, lines, routes, stateful components) and from who does the work, a developer or an agent, and compare with the reference cases below.
- If mobile is the only reason, compare with wrapping the current app in Capacitor.
- If migrating, default to an incremental migration: move state into the store and connect React with [react-store](../react-store/SKILL.md), one feature at a time. Redux apps start with the [drop-in store](https://inglorious.dev/store/advanced/migration.html).

### Reference cases

- **Fattura Facile, Angular → Inglorious Web** ([port](https://github.com/FatturaFacile/web-frontend-inglorious), [benchmarks](https://github.com/FatturaFacile/web-frontend-inglorious/blob/main/BENCHMARKS.md)). Start: a well-structured Angular 22 app (standalone components, signals, NgRx Signal Store, ng-zorro) with 8,300 feature lines, used as the spec. Result: 25 lazily loaded pages in 5,300 feature lines, same API and translations, strict TypeScript, smoke tests. Done in about 4 hours by Claude Code with the Forge skills, steered by the framework's author: no code written by hand and little reviewed. A messier start, a developer new to Forge or domain fixes without tests take longer: scale from the measured size and these differences.
