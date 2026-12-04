// Ready-made starting points: each prompt tells the agent which skills to load before it writes code.
import * as z from "zod/v4"

import { docUri, skillUri } from "./resources.js"
import { docMarkdown, skillMarkdown } from "./tools/forge.js"

const MIGRATION_DOC = "docs/store/docs/advanced/migration.md"
const MARKDOWN = "text/markdown"

export function registerPrompts(server) {
  server.registerPrompt(
    "use-forge",
    {
      title: "Forge skill map",
      description:
        "Load the forge skill. It routes a goal to the other skills.",
    },
    () => ({
      description: "Forge skill map",
      messages: [userText(skillMarkdown("forge"))],
    }),
  )

  server.registerPrompt(
    "write-inglorious",
    {
      title: "Write Inglorious code",
      description: "Ask for Forge code and name the skills to read first.",
      argsSchema: z.object({
        task: z.string().describe("What to build or change"),
        surface: z
          .enum(["app", "game", "site", "store"])
          .optional()
          .describe("Which surface the task uses. Default app"),
      }),
    },
    ({ task, surface = "app" }) => ({
      description: "Write Inglorious code",
      messages: [
        userText(
          [
            "Write this with Inglorious Forge.",
            `Task: ${task}`,
            `Surface: ${surface}`,
            "Call read-skill for forge and forge-best-practices, then for the skills the forge skill names for this surface.",
            "Call read-doc or search when you need a page.",
            "Use entity data, type handlers, and notify. Do not invent APIs.",
          ].join("\n"),
        ),
      ],
    }),
  )

  server.registerPrompt(
    "migrate-from-redux",
    {
      title: "Migrate from Redux",
      description:
        "Load the store migration guide and the store skill, then migrate a Redux codebase.",
      argsSchema: z.object({
        focus: z
          .string()
          .optional()
          .describe("What to migrate first, such as a slice or a feature"),
      }),
    },
    ({ focus }) => ({
      description: "Migrate from Redux to @inglorious/store",
      messages: [
        userText(
          [
            "Migrate this Redux code to @inglorious/store.",
            focus ? `Start with: ${focus}` : "",
            "The migration guide and the store skill follow. Follow them, call get-api for exact signatures, and call validate-imports on the final files.",
          ]
            .filter(Boolean)
            .join("\n"),
        ),
        userResource(docUri(MIGRATION_DOC), docMarkdown(MIGRATION_DOC)),
        userResource(skillUri("store"), skillMarkdown("store")),
      ],
    }),
  )
}

function userText(text) {
  return { role: "user", content: { type: "text", text } }
}

function userResource(uri, text) {
  return {
    role: "user",
    content: { type: "resource", resource: { uri, mimeType: MARKDOWN, text } },
  }
}
