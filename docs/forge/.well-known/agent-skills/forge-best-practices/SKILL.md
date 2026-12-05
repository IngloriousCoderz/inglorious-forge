---
name: forge-best-practices
description: Code style for Inglorious Forge and projects in its style - kebab-case paths, named numbers, exports before support functions, `@/` and `#types` imports instead of `../`, types in types/. Load when writing, moving, or reviewing such code.
---

# Forge Best Practices

Package-specific rules: [web-best-practices](../web-best-practices/SKILL.md), [ui-best-practices](../ui-best-practices/SKILL.md), [engine-best-practices](../engine-best-practices/SKILL.md).

## Which package

Generic code goes upstream as soon as it works, not when a second project needs it. Put it in the narrowest package every user of it already depends on: [utils](../utils/SKILL.md) for support functions any project could use (pure, plain data, like lodash or dayjs), the engine for what only games need (entities, ticks, input, the page a game runs in), web or ui for what only apps need, capacitor for tooling. Utils depends on nothing of ours, so nothing in it may know about entities, events or the store.

## Naming

- Every file and folder is kebab-case, components included. Exported names stay camelCase/PascalCase.
- Exempt: names a tool dictates (`README.md`, `CHANGELOG.md`, `SKILL.md`, `.storybook/`, SSX `_slug.js`/`__path.js`, `__snapshots__`).
- Booleans read as booleans: `isX`, `hasX`, `canX`.
- Events, and so their handlers, are named as things that happen, subject first, in the base verb: `legendToggle`, `overlaysClose`, `recordingSave`, not `toggleLegend` (a handler reads as "on legend toggle"), nor past tense (`taskComplete`, not `taskCompleted`). No `handle` prefix. A verb that comes with its particle stays whole, as it is said: `moveLeft`, `signIn`, `checkUp` ("on move left", not "on left move"), and so do the input actions keys and buttons map to (`press`, `moveUp`). This holds wherever an event is named: handlers, `notify`, a button's `action`, a key's mapping. A scoped event or an entity's own action may be a bare verb (`#form1:submit`, `jump`); built-ins (`add`, `remove`, `pause`, `resume`) are exempt. Store specifics: [store](../store/SKILL.md), Events.
- On rename, update every import and doc in the same change.

## Numbers

Name every number as a constant below the imports, after its meaning (`ONE_SECOND`, not `ONE`). Equal values with different meanings stay separate constants. Exempt: tests, stories, and vector components (destructure `const [x, y] = entity.position`).

## File layout

1. imports (sorted by `eslint --fix`)
2. constants
3. exports
4. support functions, as `function` declarations (they hoist; arrow `const`s don't)

Don't reorder existing exports. Move a function's doc comment with it.

## Imports

In apps and games, import from the same folder or below with a relative path (`./message`, `./store/entities`), from anywhere else in `src/` with `@/` (`@/store`, not `../../store`), and type declarations from `#types` (`import type { AppState } from "#types"`, not `../../../types`). Never `../`. `@/` is an alias for `src/` set up in `vite.config` (SSX does it itself), in `tsconfig.json`/`jsconfig.json` for editors, and in the import map of `minimal`. `#types` is the `imports` field of `package.json`, pointing to `types/index.d.ts`; it reads as nothing in `src/`, so there is no `@/types`. Published packages keep relative imports: their consumers resolve neither.

Inside forge's own packages every import carries its extension, relative or from another package (`./layer.js`, `@inglorious/utils/math/vector.js`, `@inglorious/engine/test.js`), so the framework's modules can load straight from a CDN through an import map, where nothing adds a missing `.js`. Entries a package names in its `exports` without a file of that name (`@inglorious/store`, `@inglorious/web/router`) are written as named. Apps and games are free either way.

## Types

Type definitions live in `types/*.d.ts` at the project root, one per subject, never in `.js`/`.ts` code. Import with `import type` or JSDoc `@typedef {import(...)}`. Keep `skipLibCheck` off unless a library's typings break. No code in `types/`.

## Comments

No comments that narrate, restate names or explain history. Keep only ones that stop a reader from undoing a non-obvious decision.

## Before committing

Run `pnpm format` and `pnpm lint` from the root and fix warnings in touched files. Never `--no-verify`. A new workspace needs an `eslint.config.js` and a `"lint": "eslint ."` script.
