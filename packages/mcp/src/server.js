import { McpServer } from "@modelcontextprotocol/server"
import * as z from "zod/v4"

import { SERVER_NAME } from "./config.js"
import { searchCorpus } from "./corpus/search.js"
import { INSTRUCTIONS } from "./instructions.js"
import { registerPrompts } from "./prompts.js"
import { registerResources } from "./resources.js"
import { getApiText } from "./tools/api.js"
import { createCommandText } from "./tools/command.js"
import { getExampleText, listExamplesText } from "./tools/examples.js"
import {
  listDocsText,
  listPackagesText,
  listSkillsText,
  readDocText,
  readFileText,
  readPackageText,
  readSkillText,
  scaffoldText,
} from "./tools/forge.js"
import { validateImportsText } from "./tools/validate.js"

const MIN_COUNT = 1
const MAX_SPECS = 8
const MAX_HITS = 20
const DEFAULT_HITS = 8
const MIN_QUERY = 2
const READ = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
}
// read-file can reach GitHub for a path the corpus does not hold.
const READ_OPEN = { ...READ, openWorldHint: true }

/** A server with the 14 tools, the skill and doc resources and the prompts, to connect to any transport. */
export function createServer({ version = "0.0.0" } = {}) {
  const server = new McpServer(
    { name: SERVER_NAME, version },
    { instructions: INSTRUCTIONS },
  )
  registerForgeTools(server)
  registerCodeTools(server)
  registerResources(server)
  registerPrompts(server)
  return server
}

function registerForgeTools(server) {
  server.registerTool(
    "list-skills",
    {
      title: "List Forge skills",
      description:
        "List the agent skills published at https://inglorious.dev/.well-known/agent-skills/. Usually unnecessary: read-skill forge routes you to the skills you need.",
      annotations: READ,
    },
    async () => guard(() => listSkillsText()),
  )

  server.registerTool(
    "read-skill",
    {
      title: "Read a Forge skill",
      description:
        "Read one published skill, such as forge, web, store, ui, create-app, or engine. Start with forge; then read only the skills it routes you to.",
      inputSchema: z.object({
        name: z.string().describe("Skill name, for example web or create-app"),
      }),
      annotations: READ,
    },
    async ({ name }) => guard(() => readSkillText(name)),
  )

  server.registerTool(
    "list-docs",
    {
      title: "List Forge docs",
      description:
        "List doc files for a site. Sites: web, store, charts, motion, ssx, create-app, engine, ui, forge, examples, stackblitz. Omit site to list every doc page.",
      inputSchema: z.object({
        site: z
          .string()
          .min(MIN_COUNT)
          .optional()
          .describe("Doc site or examples or stackblitz"),
        kind: z
          .enum(["pages", "stories", "all"])
          .optional()
          .describe(
            "pages (default), stories, or all. pages is markdown and homepage HTML. stories is Storybook source.",
          ),
      }),
      annotations: READ,
    },
    async ({ site, kind }) => guard(() => listDocsText(site, kind ?? "pages")),
  )

  server.registerTool(
    "read-doc",
    {
      title: "Read a Forge doc",
      description:
        "Read one doc by repo path, site path, inglorious.dev URL, or GitHub URL. Example: web/guide/getting-started or https://inglorious.dev/store/api/reference.html. A bare site name such as web returns that site index. A package with no doc site, such as utils, returns its README.",
      inputSchema: z.object({
        ref: z.string().describe("Path or URL of the page"),
      }),
      annotations: READ,
    },
    async ({ ref }) => guard(() => readDocText(ref)),
  )

  server.registerTool(
    "search",
    {
      title: "Search Forge docs, skills and examples",
      description:
        "Search skill text, doc pages, package READMEs and examples. Uses an offline index (instant, with snippets, path and url). If an example matches, open it with get-example before any read-file.",
      inputSchema: z.object({
        query: z
          .string()
          .min(MIN_QUERY)
          .describe("Words or a symbol, such as createStore or withMotion"),
        scope: z
          .enum(["all", "skills", "docs", "examples"])
          .optional()
          .describe("all (default), skills, docs, or examples"),
        limit: z
          .number()
          .int()
          .min(MIN_COUNT)
          .max(MAX_HITS)
          .optional()
          .describe("Maximum hits. Default 8."),
        package: z
          .string()
          .optional()
          .describe(
            "Only hits for one package or doc site, such as web, store, or engine",
          ),
      }),
      annotations: READ,
    },
    async ({ query, scope, limit, package: pkg }) =>
      guard(() =>
        searchCorpus(query, scope ?? "all", limit ?? DEFAULT_HITS, pkg),
      ),
  )

  server.registerTool(
    "list-examples",
    {
      title: "List Forge examples",
      description:
        "List the example projects (apps and games) with the @inglorious packages each one uses and a one-line description. Optionally filter by package, such as engine, web, or store.",
      inputSchema: z.object({
        package: z
          .string()
          .optional()
          .describe(
            "Only examples that use this package, for example engine or @inglorious/web",
          ),
      }),
      annotations: READ,
    },
    async ({ package: pkg }) => guard(() => listExamplesText(pkg)),
  )

  server.registerTool(
    "get-example",
    {
      title: "Get one example project",
      description:
        "Preferred way to see working code: returns the whole example in one call. Contents: README, file tree and file contents (capped near 40 KB). Names come from list-examples, such as pong, web-router, or react-todomvc.",
      inputSchema: z.object({
        name: z
          .string()
          .describe("Example name, for example pong or games/pong"),
      }),
      annotations: READ,
    },
    async ({ name }) => guard(() => getExampleText(name)),
  )
}

function registerCodeTools(server) {
  server.registerTool(
    "get-api",
    {
      title: "Get the API of @inglorious imports",
      description:
        "Exact API of an @inglorious/* import (exports, type signatures, props, event payloads) in one call. Use this instead of read-file on package source or .d.ts files.",
      inputSchema: z.object({
        specs: z
          .array(z.string())
          .min(MIN_COUNT)
          .max(MAX_SPECS)
          .describe(
            "Import specifiers, for example @inglorious/web/form, @inglorious/ui/controls/input, @inglorious/store",
          ),
        names: z
          .array(z.string())
          .optional()
          .describe(
            "Optional export or type names to focus on; returns only those declarations and the types they use",
          ),
      }),
      annotations: READ,
    },
    async ({ specs, names }) => guard(() => getApiText(specs, names ?? [])),
  )

  server.registerTool(
    "validate-imports",
    {
      title: "Validate @inglorious imports",
      description:
        "Call once on the file you'll keep, not on every draft. Checks every import or require of @inglorious/<pkg>[/<subpath>] against the real package exports. Reports unknown packages, unknown subpaths (with the valid ones), and unknown named exports (with closest names and the subpath that exports them). Catches hallucinated APIs.",
      inputSchema: z.object({
        code: z.string().describe("Source code to check"),
        filename: z
          .string()
          .optional()
          .describe("Optional file name, only used in the report"),
      }),
      annotations: READ,
    },
    async ({ code, filename }) =>
      guard(() => validateImportsText(code, filename)),
  )

  server.registerTool(
    "list-packages",
    {
      title: "List @inglorious packages",
      description:
        "List every package in the monorepo with its npm name, version, homepage, bin, and export keys.",
      annotations: READ,
    },
    async () => guard(() => listPackagesText()),
  )

  server.registerTool(
    "read-package",
    {
      title: "Read one @inglorious package",
      description:
        "Read one package manifest summary and its README. Accepts the npm name, the folder, or @inglorious/<folder>.",
      inputSchema: z.object({
        name: z
          .string()
          .describe(
            "Package name or folder, for example @inglorious/web or store",
          ),
      }),
      annotations: READ,
    },
    async ({ name }) => guard(() => readPackageText(name)),
  )

  server.registerTool(
    "read-file",
    {
      title: "Read a Forge repo file",
      description:
        "Avoid for package APIs; use get-api. For one known path only; not a substitute for get-example or read-doc. Reads one text file from IngloriousCoderz/inglorious-forge by its repo path. Example: packages/store/src/index.js or examples/apps/web-todomvc/README.md.",
      inputSchema: z.object({
        path: z
          .string()
          .describe("Path inside the repo, with no leading slash"),
      }),
      annotations: READ_OPEN,
    },
    async ({ path }) => guard(() => readFileText(path)),
  )

  server.registerTool(
    "scaffold",
    {
      title: "Read a StackBlitz starter",
      description:
        "Return the published browser starter for app, app-ts, game, or game-ts. This is the StackBlitz demo, not the create-app output. Call read-skill create-app or create-game for project flags.",
      inputSchema: z.object({
        template: z
          .enum(["app", "app-ts", "game", "game-ts"])
          .describe("Starter id"),
      }),
      annotations: READ,
    },
    async ({ template }) => guard(() => scaffoldText(template)),
  )

  server.registerTool(
    "create-command",
    {
      title: "Build a non-interactive create command",
      description:
        "Return the exact `pnpm create @inglorious/app|game` command with EVERY prompt answered by a flag (each boolean is --x or --no-x), one line per flag, and a warning. Run it as written: omitting flags makes the CLI prompt and hang coding agents. Flags come from the create-app options doc and the create-app / create-game skills.",
      inputSchema: z.object({
        kind: z.enum(["app", "game"]),
        name: z.string().describe("Project folder name, for example my-app"),
        template: z
          .string()
          .optional()
          .describe(
            "app: minimal|js|ts|ssx-js|ssx-ts (default ts). game: ijs|its|js|ts|minimal (default ijs)",
          ),
        syntax: z
          .enum(["lit-html", "jsx", "vue"])
          .optional()
          .describe("App only. Default lit-html"),
        ui: z.boolean().optional().describe("App js/ts only. Default true"),
        theme: z
          .enum([
            "inglorious",
            "material-ui",
            "material-3",
            "bootstrap",
            "ios-18",
            "ios-26",
          ])
          .optional()
          .describe("App with UI. Default inglorious"),
        mobile: z.boolean().optional().describe("Capacitor. Default false"),
        routing: z.boolean().optional().describe("App only. Default true"),
        transitions: z
          .boolean()
          .optional()
          .describe("App only, needs routing and UI. Default true"),
        icons: z
          .array(z.enum(["material", "fontawesome", "lucide"]))
          .optional()
          .describe("App with UI. Default material"),
        i18n: z.boolean().optional(),
        languages: z
          .array(z.string())
          .optional()
          .describe('For example ["en","it"]; the first is the default'),
        analytics: z.boolean().optional(),
        auth: z.boolean().optional(),
        authMethods: z.array(z.enum(["password", "code"])).optional(),
        push: z.boolean().optional().describe("App only. Turns PWA on"),
        pwa: z.boolean().optional().describe("Default false"),
        ci: z
          .boolean()
          .optional()
          .describe("App only, needs mobile. Default false"),
        skills: z
          .boolean()
          .optional()
          .describe("Default true; not for minimal"),
        appId: z
          .string()
          .optional()
          .describe(
            "Reverse-domain id such as com.example.myapp; used with mobile",
          ),
        appName: z
          .string()
          .optional()
          .describe('Display name, for example "My App"'),
      }),
      annotations: READ,
    },
    async (input) => guard(() => createCommandText(input)),
  )
}

// A thrown error must become a tool error: letting it escape would break the stdio stream.
async function guard(run) {
  try {
    return { content: [{ type: "text", text: await run() }] }
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error)
    return { content: [{ type: "text", text }], isError: true }
  }
}
