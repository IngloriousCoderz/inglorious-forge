import { Client } from "@modelcontextprotocol/client"
import { InMemoryTransport } from "@modelcontextprotocol/server"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { createServer } from "./index.js"

const TOOLS = [
  "create-command",
  "get-api",
  "get-example",
  "list-docs",
  "list-examples",
  "list-packages",
  "list-skills",
  "read-doc",
  "read-file",
  "read-package",
  "read-skill",
  "scaffold",
  "search",
  "validate-imports",
]

describe("the server, over an in-process transport", () => {
  let client

  beforeAll(async () => {
    vi.stubEnv("INGLORIOUS_MCP_OFFLINE", "1")
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair()
    await createServer().connect(serverSide)
    client = new Client({ name: "test", version: "0.0.0" })
    await client.connect(clientSide)
  })

  afterAll(async () => {
    await client.close()
    vi.unstubAllEnvs()
  })

  it("lists the 14 tools", async () => {
    const { tools } = await client.listTools()
    expect(tools.map((tool) => tool.name).sort()).toEqual(TOOLS)
  })

  it("answers a tool call", async () => {
    const result = await client.callTool({
      name: "validate-imports",
      arguments: { code: `import { useStore } from "@inglorious/web"` },
    })
    expect(result.isError).toBeFalsy()
    expect(result.content[0].text).toMatch(/❌ useStore/)
  })

  async function call(name, args = {}) {
    const result = await client.callTool({ name, arguments: args })
    return { ...result, text: result.content[0].text }
  }

  it("gets an example, and suggests names for an unknown one", async () => {
    const known = await call("get-example", { name: "pong" })
    expect(known.isError).toBeFalsy()
    expect(known.text).toMatch(/# Example: pong/)

    const unknown = await call("get-example", { name: "pogn" })
    expect(unknown.isError).toBe(true)
    expect(unknown.text).toMatch(/No example named "pogn". Closest: .*pong/)
  })

  it("reads a doc by repo path, short path and inglorious.dev URL", async () => {
    const refs = [
      "docs/store/docs/api/reference.md",
      "store/api/reference",
      "https://inglorious.dev/store/api/reference.html",
    ]
    for (const ref of refs) {
      const { text, isError } = await call("read-doc", { ref })
      expect(isError).toBeFalsy()
      expect(text).toMatch(/^repo: docs\/store\/docs\/api\/reference\.md/)
    }
  })

  it("turns an unknown doc into a tool error", async () => {
    const { isError } = await call("read-doc", { ref: "nope/nothing" })
    expect(isError).toBe(true)
  })

  it("lists the packages", async () => {
    const { text } = await call("list-packages")
    expect(text).toMatch(/^\d+ packages/)
    expect(text).toMatch(/@inglorious\/mcp \| mcp \|/)
  })

  it("returns a starter, and refuses a repo file it does not hold when offline", async () => {
    const starter = await call("scaffold", { template: "app-ts" })
    expect(starter.text).toMatch(/starter: app-ts/)

    const missing = await call("read-file", {
      path: "packages/store/src/not-there.js",
    })
    expect(missing.isError).toBe(true)
    expect(missing.text).toMatch(/INGLORIOUS_MCP_OFFLINE/)
  })

  it("lists a resource for every skill and doc page", async () => {
    const { resources } = await client.listResources()
    const uris = resources.map((resource) => resource.uri)
    expect(uris).toContain("inglorious://skill/forge")
    expect(uris).toContain(
      "inglorious://doc/docs~store~docs~advanced~migration.md",
    )
    expect(
      uris.every((uri) => /^inglorious:\/\/(skill|doc)\/[^/]+$/.test(uri)),
    ).toBe(true)
  })

  it("reads a skill and a doc as markdown", async () => {
    const skill = await client.readResource({ uri: "inglorious://skill/store" })
    expect(skill.contents[0].mimeType).toBe("text/markdown")
    expect(skill.contents[0].text).toMatch(/store/i)

    const doc = await client.readResource({
      uri: "inglorious://doc/docs~store~docs~advanced~migration.md",
    })
    expect(doc.contents[0].text).toMatch(/redux/i)
  })

  it("does not find a resource the corpus lacks", async () => {
    await expect(
      client.readResource({ uri: "inglorious://skill/nope" }),
    ).rejects.toThrow()
    await expect(
      client.readResource({ uri: "inglorious://doc/docs~nope.md" }),
    ).rejects.toThrow()
    await expect(
      client.readResource({ uri: "inglorious://doc/..~secrets" }),
    ).rejects.toThrow()
  })

  it("completes skill names and doc paths", async () => {
    const ref = { type: "ref/resource", uri: "inglorious://skill/{name}" }
    const skills = await client.complete({
      ref,
      argument: { name: "name", value: "web" },
    })
    expect(skills.completion.values).toContain("web-best-practices")
    expect(
      skills.completion.values.every((name) => name.startsWith("web")),
    ).toBe(true)

    const docs = await client.complete({
      ref: { type: "ref/resource", uri: "inglorious://doc/{path}" },
      argument: { name: "path", value: "docs~store~docs~advanced~" },
    })
    expect(docs.completion.values).toContain(
      "docs~store~docs~advanced~migration.md",
    )
  })

  it("lists the three prompts", async () => {
    const { prompts } = await client.listPrompts()
    expect(prompts.map((prompt) => prompt.name).sort()).toEqual([
      "migrate-from-redux",
      "use-forge",
      "write-inglorious",
    ])
  })

  it("serves the forge skill as the use-forge prompt", async () => {
    const { messages } = await client.getPrompt({ name: "use-forge" })
    expect(messages[0].role).toBe("user")
    expect(messages[0].content.text).toMatch(/forge/i)
  })

  it("names the task and the surface in write-inglorious", async () => {
    const { messages } = await client.getPrompt({
      name: "write-inglorious",
      arguments: { task: "a todo list", surface: "game" },
    })
    const { text } = messages[0].content
    expect(text).toMatch(/Task: a todo list/)
    expect(text).toMatch(/Surface: game/)
    expect(text).toMatch(/read-skill/)

    const fallback = await client.getPrompt({
      name: "write-inglorious",
      arguments: { task: "a todo list" },
    })
    expect(fallback.messages[0].content.text).toMatch(/Surface: app/)
  })

  it("loads the migration guide and the store skill in migrate-from-redux", async () => {
    const { messages } = await client.getPrompt({
      name: "migrate-from-redux",
      arguments: { focus: "the cart slice" },
    })
    expect(messages[0].content.text).toMatch(/Start with: the cart slice/)
    const resources = messages
      .map((message) => message.content)
      .filter((content) => content.type === "resource")
      .map((content) => content.resource)
    expect(resources.map((resource) => resource.uri)).toEqual([
      "inglorious://doc/docs~store~docs~advanced~migration.md",
      "inglorious://skill/store",
    ])
    expect(resources[0].text).toMatch(/redux/i)
  })

  it("turns a failure into a tool error", async () => {
    const result = await call("get-example", { name: "nope" })
    expect(result.isError).toBe(true)
  })

  it("explains the workflow in its instructions", () => {
    expect(client.getInstructions()).toMatch(/read-skill forge/)
  })
})
