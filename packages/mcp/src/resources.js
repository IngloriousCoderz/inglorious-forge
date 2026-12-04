// The skills and docs as MCP resources, for clients that attach context instead of calling tools.
import {
  ResourceNotFoundError,
  ResourceTemplate,
} from "@modelcontextprotocol/server"

import { assertRepoPath } from "./net.js"
import {
  docMarkdown,
  listDocPaths,
  listSkillSummaries,
  skillMarkdown,
} from "./tools/forge.js"

const MARKDOWN = "text/markdown"
const SKILL_URI = "inglorious://skill/"
const DOC_URI = "inglorious://doc/"

/** A resource URI is one path segment, so a doc path spells its slashes as `~`. */
export function docUri(path) {
  return `${DOC_URI}${path.replaceAll("/", "~")}`
}

export function skillUri(name) {
  return `${SKILL_URI}${name}`
}

export function registerResources(server) {
  server.registerResource(
    "skill",
    new ResourceTemplate(`${SKILL_URI}{name}`, {
      list: () => ({
        resources: listSkillSummaries().map(({ name, description }) => ({
          uri: skillUri(name),
          name,
          description,
          mimeType: MARKDOWN,
        })),
      }),
      complete: {
        name: (value) =>
          listSkillSummaries()
            .map(({ name }) => name)
            .filter((name) => name.startsWith(value.trim().toLowerCase())),
      },
    }),
    {
      title: "Forge skill",
      description: "One published agent skill, such as forge or web.",
      mimeType: MARKDOWN,
    },
    (uri, { name }) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: MARKDOWN,
          text: readOrNotFound(uri, () => skillMarkdown(name)),
        },
      ],
    }),
  )

  server.registerResource(
    "doc",
    new ResourceTemplate(`${DOC_URI}{path}`, {
      list: () => ({
        resources: listDocPaths().map((path) => ({
          uri: docUri(path),
          name: path,
          mimeType: MARKDOWN,
        })),
      }),
      complete: {
        path: (value) =>
          listDocPaths()
            .map((path) => docUri(path).slice(DOC_URI.length))
            .filter((token) => token.startsWith(value)),
      },
    }),
    {
      title: "Forge doc",
      description:
        "One doc page or package README, by repo path with each / written as ~.",
      mimeType: MARKDOWN,
    },
    (uri, { path }) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: MARKDOWN,
          text: readOrNotFound(uri, () =>
            docMarkdown(assertRepoPath(path.replaceAll("~", "/"))),
          ),
        },
      ],
    }),
  )
}

// The corpus is the only source, so any failure to read means the resource does not exist.
function readOrNotFound(uri, read) {
  try {
    return read()
  } catch {
    throw new ResourceNotFoundError(uri.href)
  }
}
