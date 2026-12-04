import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const SKIPPED_FOLDERS = new Set([
  ".git",
  ".turbo",
  ".vercel",
  "coverage",
  "dist",
  "node_modules",
  "storybook-static",
])

/** The checkout at `root`: every file path (relative, with slashes) and a reader for them. */
export function openRepo(root) {
  const paths = []
  collect(root, "", paths)
  paths.sort()
  return {
    root,
    paths,
    pathSet: new Set(paths),
    read: (path) => readFileSync(join(root, path), "utf8"),
  }
}

function collect(root, prefix, out) {
  for (const entry of readdirSync(join(root, prefix), {
    withFileTypes: true,
  })) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory() && !SKIPPED_FOLDERS.has(entry.name))
      collect(root, path, out)
    else if (entry.isFile()) out.push(path)
  }
}
