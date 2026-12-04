# @inglorious/mcp

An [MCP](https://modelcontextprotocol.io) server that gives coding agents Inglorious Forge: it searches the docs, hands over working example code and exact APIs, writes non-interactive create commands, and checks the imports an agent wrote against the real packages.

It runs over stdio and works offline: everything it knows is a corpus built from this monorepo when the package is published. Only `read-file` can reach GitHub, for a path outside the corpus.

## Why

The [agent skills](https://inglorious.dev/.well-known/agent-skills/) tell an agent where to look. This server lets it look, and checks its work:

- **Search.** One call over every doc page, skill, package README and example, with snippets, paths and URLs.
- **Working code.** `get-example` returns a whole example project in one call, so the agent copies patterns that run instead of guessing them.
- **Exact APIs.** `get-api` returns the exports, type signatures and props of several imports at once, so the agent does not read package source file by file. A package with no `.d.ts` gets the signatures and JSDoc of its source, down to the methods of a class and the handlers of a type.
- **Create commands.** `create-command` returns the full `pnpm create @inglorious/app|game` command with every prompt answered by a flag. A create CLI run without them prompts, and an agent cannot answer.
- **Validation.** `validate-imports` catches invented packages, subpaths and named exports, and says what exists instead.

## Install

Claude Code:

```sh
claude mcp add inglorious -- npx -y @inglorious/mcp
```

Cursor, in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "inglorious": {
      "command": "npx",
      "args": ["-y", "@inglorious/mcp"]
    }
  }
}
```

Any other MCP client takes the same command: `npx -y @inglorious/mcp`.

## Tools

| Tool               | What it does                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------ |
| `list-skills`      | Lists the published agent skills.                                                                |
| `read-skill`       | Reads one skill. Start with `forge`, which routes to the others.                                 |
| `list-docs`        | Lists the doc files of a site (`web`, `store`, `engine`, `ui`, ...), `examples` or `stackblitz`. |
| `read-doc`         | Reads one doc by repo path, site path, inglorious.dev URL or GitHub URL.                         |
| `search`           | Searches skills, docs, READMEs and examples, optionally by scope or package.                     |
| `list-examples`    | Lists the example projects and the packages each one uses.                                       |
| `get-example`      | Returns one example: README, file tree and sources.                                              |
| `get-api`          | Returns the exact API of one or more `@inglorious/*` imports.                                    |
| `validate-imports` | Checks the `@inglorious/*` imports of a piece of code.                                           |
| `list-packages`    | Lists every package with its version, bin and export keys.                                       |
| `read-package`     | Reads a package summary and its README.                                                          |
| `read-file`        | Reads one repo file: from the corpus, or live from GitHub for source it does not hold.           |
| `scaffold`         | Returns the StackBlitz starter for `app`, `app-ts`, `game` or `game-ts`.                         |
| `create-command`   | Builds the non-interactive create command for an app or a game.                                  |

## Resources

Clients that attach context instead of calling tools can read the same corpus as MCP resources. Both templates list their resources and complete their variables.

| URI                         | What it holds                                                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `inglorious://skill/{name}` | One published skill, as markdown, such as `inglorious://skill/forge`.                                                                        |
| `inglorious://doc/{path}`   | One doc page or package README, by repo path with each `/` written as `~`, such as `inglorious://doc/docs~store~docs~advanced~migration.md`. |

## Prompts

| Prompt               | Arguments                                                     | What it does                                                                        |
| -------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `use-forge`          |                                                               | Loads the `forge` skill, which routes a goal to the other skills.                   |
| `write-inglorious`   | `task`, optional `surface` (`app`, `game`, `site` or `store`) | Asks for Forge code and names the skills to read first.                             |
| `migrate-from-redux` | optional `focus`                                              | Loads the store migration guide and the `store` skill, then asks for the migration. |

## The corpus

`data/corpus.json` is generated by `scripts/build-corpus.js` from the checkout it runs in: the docs sites, the skills, every package's `package.json`, README, `types` and `src`, and the examples. It is git-ignored; `pnpm test` and `npm pack` build it, and the published tarball includes it.

```sh
pnpm --filter @inglorious/mcp build:corpus
```

`read-file` falls back to GitHub for a path the corpus does not hold, such as package source. Set `INGLORIOUS_MCP_OFFLINE=1` to turn that off.

## Use it from code

```js
import { createServer } from "@inglorious/mcp"
```

`createServer()` returns an `McpServer` to connect to any transport.

## License

MIT
