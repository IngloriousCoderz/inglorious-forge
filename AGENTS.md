# Inglorious Forge

A pnpm and Turbo monorepo for an entity-based JavaScript framework: state is a store of plain entities, types hold the behavior, and everything that happens is an event. [README.md](README.md) lists the packages.

## Where things are

- `packages/`: the published `@inglorious/*` packages.
- `docs/`: one documentation site per folder, deployed under `inglorious.dev`. `docs/forge` is the static landing page. The documentation of `ui` is the Storybook in `packages/ui`, and that of `utils` is in `docs/engine`.
- `docs/forge/.well-known/agent-skills/`: the source of the published agent skills. Edit them here, never the installed copies in `.agents/` and `.claude/`.
- `examples/` and `benchmarks/`: apps and games that use the packages.
- `stackblitz/`: generated from the `create-app` and `create-game` templates by `pnpm stackblitz`. Never edit it by hand.

Some folders have their own `AGENTS.md`: read it before working there.

## Skills first

Before you write or review code, load the skills for the packages you touch, along with `forge-best-practices`. If you don't know which ones, start from `forge`. If they aren't installed, read them in `docs/forge/.well-known/agent-skills/`.

[CONTRIBUTING.md](CONTRIBUTING.md) explains the code style and the component conventions.

## A complete change

1. Put generic code in the narrowest package that all its users already depend on, and look for an existing helper first, above all in `packages/utils`.
2. Add or update the tests.
3. When an API changes, update every caller in the monorepo, the scaffolders' templates included. Leave no aliases or shims behind.
4. Update the documentation in the same change: the docs site, the package's README and its skill. Describe how things are now, not how they were.
5. Add a changeset in `.changeset/` for the published packages whose behavior or API changes. A breaking change is always a `major`, and its changeset explains how to migrate. Never bump versions or edit a `CHANGELOG.md` by hand.

## Commands

Run them from the root. For a single package, add a filter: `pnpm --filter @inglorious/store test`.

- `pnpm test`: all the tests.
- `pnpm lint`: ESLint, plus checks on the docs, the skills and `stackblitz/`.
- `pnpm format`: Prettier.
- `pnpm skills:index`: after adding a skill or changing its description.
- `pnpm stackblitz`: after changing a scaffolder's template.

Before you finish, run the tests and the linter on what you touched, and fix warnings too.
