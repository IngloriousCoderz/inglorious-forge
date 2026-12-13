---
title: Agent Skills
description: Skills that teach coding agents the framework's conventions
---

# Agent Skills

Inglorious Forge has skills for coding agents, such as Claude Code, Codex, Cursor and Gemini: focused references on each package's API and conventions, which an agent loads only when a task needs them. They cover the whole ecosystem, from the store and the web framework to the game engine.

## In an existing project

Choose the skills and the agents to install them for:

```bash
pnpm dlx skills add https://inglorious.dev
```

Or name the skills you want:

```bash
pnpm dlx skills add https://inglorious.dev --skill store web web-best-practices
```

The [catalog](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/docs/forge/.well-known/agent-skills#skills) lists them all. Start from `forge`, which routes an agent to the right ones.

## In a new project

| Question                            | Flag                       |
| ----------------------------------- | -------------------------- |
| Add agent skills for coding agents? | `--skills` / `--no-skills` |

Saying yes runs the [skills CLI](https://skills.sh) in the new project. It asks which coding agents to install for (Claude Code, Codex and others), and installs the [Inglorious Forge skills](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/docs/forge/.well-known/agent-skills) that match the project:

- always: `forge`, `forge-best-practices`, `app-recipe`, `store`, `web`, `web-best-practices`;
- with SSX: `ssx`;
- with JSX or Vue: `vite-plugin-jsx` or `vite-plugin-vue`;
- with Inglorious UI: `ui`, `ui-best-practices`;
- with translations: `i18n`;
- with analytics or push: `firebase`;
- with sign-in or push: `supabase`.

`app-recipe` walks an agent through building and shipping an app on this stack: accounts to open, build order, the local backend, database rules, deploys and store releases.

If the install fails, the CLI prints the command to retry it. Skills aren't available for the `minimal` template.

The StackBlitz versions of the `js` and `ts` templates ([`inglorious.dev/new/app`](https://inglorious.dev/new/app) and [`inglorious.dev/new/app-ts`](https://inglorious.dev/new/app-ts)) come with the same skills installed: in `.agents/skills` and `.claude/skills`, and listed in `.bolt/prompt` for Bolt.
