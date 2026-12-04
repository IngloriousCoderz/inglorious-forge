// The one live call this server can make: read-file for a repo path the corpus does not hold,
// such as package source. Set INGLORIOUS_MCP_OFFLINE=1 to turn it off.
import process from "node:process"

import { BRANCH, MAX_LIVE_CHARS, REPO } from "./config.js"
import { FIRST, NEXT, NONE } from "./numbers.js"

const MAX_PATH_LENGTH = 400
const NOT_FOUND_STATUS = 404
const TEXT_EXTENSIONS = new Set([
  ".md",
  ".mdx",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".jsx",
  ".json",
  ".html",
  ".css",
  ".txt",
  ".ijs",
  ".its",
  ".vue",
  ".toml",
  ".yml",
  ".yaml",
])
const TEXT_NAMES = new Set(["README", "LICENSE", ".gitignore"])

const cache = new Map()

export function githubBlobUrl(path) {
  return `https://github.com/${REPO}/blob/${BRANCH}/${encodePath(path)}`
}

/** Rejects anything that is not a plain relative path inside the repo. */
export function assertRepoPath(path) {
  const clean = path.replace(/\\/g, "/")
  const invalid =
    clean.length === NONE ||
    clean.length > MAX_PATH_LENGTH ||
    clean.startsWith("/") ||
    clean.endsWith("/") ||
    clean
      .split("/")
      .some((part) => part === "" || part === "." || part === "..") ||
    !/^[A-Za-z0-9._/-]+$/.test(clean)
  if (invalid) throw new Error(`Rejected path ${path}`)
  return clean
}

export async function fetchRepoFile(path) {
  if (process.env.INGLORIOUS_MCP_OFFLINE) {
    throw new Error(
      `${path} is not in the offline corpus, and INGLORIOUS_MCP_OFFLINE is set.`,
    )
  }
  if (!isTextPath(path))
    throw new Error(`${path} is not a text file this server reads`)
  if (cache.has(path)) return cache.get(path)
  const url = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${encodePath(path)}`
  const response = await fetch(url, {
    headers: { "User-Agent": "inglorious-mcp" },
  })
  if (response.status === NOT_FOUND_STATUS) throw new Error(`No file ${path}`)
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  const body = await response.text()
  if (body.length > MAX_LIVE_CHARS)
    throw new Error(`${path} is larger than ${MAX_LIVE_CHARS} characters`)
  cache.set(path, body)
  return body
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/")
}

function isTextPath(path) {
  const name = path.slice(path.lastIndexOf("/") + NEXT)
  if (TEXT_NAMES.has(name)) return true
  const dot = name.lastIndexOf(".")
  return dot > FIRST && TEXT_EXTENSIONS.has(name.slice(dot).toLowerCase())
}
