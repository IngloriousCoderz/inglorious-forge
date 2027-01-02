import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import path from "node:path"
import process from "node:process"

import { linkedProject, serviceRoleKey, supabaseCli } from "../project/index.js"
import { countRows, isComplete, readRows } from "./dump.js"
import { fingerprint, storageFiles } from "./storage.js"

export const DATA_FILE = "data.sql"
export const INFO_FILE = "backup.json"
export const FILES_FOLDER = "files"

const LOCAL = "local"
const PARTIAL = ".partial"
const OWNER_ONLY_FOLDER = 0o700
const OWNER_ONLY = 0o600
const OLDEST = 0
const MILLISECONDS = /\.\d+Z$/
const TIME = String.raw`\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z`
const LAST_MIGRATION =
  "select max(version) as version from supabase_migrations.schema_migrations"

/**
 * Saves a copy of the linked project's data, accounts included, and of the
 * files in its Storage, in a new folder of `folder` named after the project
 * and the time. The copy only takes that name once complete.
 *
 * @param {{
 *   folder: string,
 *   isLocal?: boolean,
 *   buckets?: string[],
 *   keep?: number,
 *   cwd?: string,
 *   cli?: typeof supabaseCli,
 *   fetch?: typeof globalThis.fetch,
 *   now?: Date,
 * }} options `buckets` limits the files to those buckets; `keep` deletes this
 *   project's older copies, once the new one is complete.
 */
export async function backUp({
  folder,
  isLocal = false,
  buckets,
  keep,
  cwd = process.cwd(),
  cli = supabaseCli,
  fetch,
  now = new Date(),
}) {
  const root = path.resolve(cwd, folder)
  refuseRepository(root)

  const source = isLocal ? LOCAL : linkedProject(cwd).ref
  const target = isLocal ? [] : [`--remote=${source}`]
  const name = `${source}-${timeName(now)}`
  const destination = path.join(root, name)
  const partial = `${destination}${PARTIAL}`

  mkdirSync(root, { recursive: true, mode: OWNER_ONLY_FOLDER })
  mkdirSync(partial, { mode: OWNER_ONLY_FOLDER })
  try {
    const dataFile = path.join(partial, DATA_FILE)
    cli(["db", "dump", ...target, "--data-only", "--use-copy", "-f", dataFile])
    chmodSync(dataFile, OWNER_ONLY)
    const dump = readFileSync(dataFile, "utf8")
    if (!isComplete(dump)) throw new Error("The data dump is cut short")

    const storage = storageFiles({
      ...(isLocal ? localApi(cli) : remoteApi(cwd, cli)),
      fetch,
    })
    const { files, missing } = await saveFiles({
      objects: readRows(dump, "storage.objects").filter(
        ({ bucket_id }) => !buckets || buckets.includes(bucket_id),
      ),
      folder: path.join(partial, FILES_FOLDER),
      storage,
    })

    const info = {
      source,
      createdAt: now.toISOString(),
      migration: lastMigration(cli, target),
      rows: countRows(dump),
      files,
      missing,
    }
    writeFileSync(
      path.join(partial, INFO_FILE),
      `${JSON.stringify(info, null, "  ")}\n`,
      { mode: OWNER_ONLY },
    )
    renameSync(partial, destination)

    const deleted = keep ? deleteOlder(root, source, keep) : []
    return { path: destination, info, deleted }
  } catch (error) {
    rmSync(partial, { recursive: true, force: true })
    throw error
  }
}

/** The address and service role key of the local stack. */
export function localApi(cli = supabaseCli) {
  const status = JSON.parse(cli(["status", "-o", "json"]))
  return { url: status.API_URL, key: status.SERVICE_ROLE_KEY }
}

/** The last migration applied to a database: the local one without `target`. */
export function lastMigration(cli, target = []) {
  const answer = JSON.parse(
    cli([
      "db",
      "query",
      ...target,
      "--read-only",
      "-o",
      "json",
      LAST_MIGRATION,
    ]),
  )
  const [row] = answer.rows ?? answer
  return row?.version ?? null
}

/** The path of a saved file within its backup. */
export function filePath(bucket, name) {
  return path.join(FILES_FOLDER, bucket, encodeURIComponent(name))
}

function remoteApi(cwd, cli) {
  const { ref, projectUrl } = linkedProject(cwd)
  return { url: projectUrl, key: serviceRoleKey(ref, cli) }
}

async function saveFiles({ objects, folder, storage }) {
  const files = []
  const missing = []
  for (const { bucket_id: bucket, name, metadata } of objects) {
    const content = await storage.read(bucket, name)
    if (!content) {
      missing.push(`${bucket}/${name}`)
      continue
    }
    const file = path.join(path.dirname(folder), filePath(bucket, name))
    mkdirSync(path.dirname(file), { recursive: true, mode: OWNER_ONLY_FOLDER })
    writeFileSync(file, content, { mode: OWNER_ONLY })
    files.push({
      bucket,
      name,
      type: JSON.parse(metadata ?? "{}")?.mimetype,
      sha256: fingerprint(content),
    })
  }
  return { files, missing }
}

// Only complete copies of this project, by their exact name: anything else in
// the folder isn't ours to delete.
function deleteOlder(root, source, keep) {
  const isCopy = new RegExp(`^${source}-${TIME}$`)
  const older = readdirSync(root)
    .filter(
      (name) =>
        isCopy.test(name) && existsSync(path.join(root, name, INFO_FILE)),
    )
    .sort()
    .slice(OLDEST, -keep)
  for (const name of older) rmSync(path.join(root, name), { recursive: true })
  return older
}

function refuseRepository(root) {
  for (let folder = root; ; folder = path.dirname(folder)) {
    if (existsSync(path.join(folder, ".git"))) {
      throw new Error(
        `${root} is in a git repository: a backup holds people's data, so keep it elsewhere`,
      )
    }
    if (folder === path.dirname(folder)) return
  }
}

function timeName(date) {
  return date.toISOString().replace(MILLISECONDS, "Z").replaceAll(":", "-")
}
