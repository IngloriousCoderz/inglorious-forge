import { execFileSync } from "node:child_process"
import { appendFileSync, readFileSync } from "node:fs"
import path from "node:path"
import process from "node:process"

import { supabaseCli } from "../project/index.js"
import { countRows, isComplete } from "./dump.js"
import {
  DATA_FILE,
  filePath,
  INFO_FILE,
  lastMigration,
  localApi,
} from "./index.js"
import { fingerprint, storageFiles } from "./storage.js"

const LOG_FILE = "restore-log.md"
const OWNER_ONLY = 0o600
const CONFIG = path.join("supabase", "config.toml")
const PROJECT_ID = /^project_id\s*=\s*"([^"]+)"/m
const SQL_ERROR = /ERROR: .*/
const COUNTED = "restored"
const SEPARATOR = "|"
const NONE = 0

/**
 * Replaces the local stack's data and files with a backup's, checks that every
 * row and file arrived, and adds the date and outcome to a log next to the
 * backup. It never writes to a hosted project.
 *
 * The local stack is then a copy with real people in it, so it can no longer
 * reach them by itself: its cron jobs are off, and its database doesn't know
 * the address of the Edge Functions. `supabase stop --no-backup` and then
 * `supabase start` bring both back, and delete the data and files.
 *
 * @param {{
 *   backup: string,
 *   cwd?: string,
 *   cli?: typeof supabaseCli,
 *   sql?: typeof localSql,
 *   fetch?: typeof globalThis.fetch,
 *   now?: Date,
 * }} options
 */
export async function restore({
  backup,
  cwd = process.cwd(),
  cli = supabaseCli,
  sql = localSql,
  fetch,
  now = new Date(),
}) {
  const folder = path.resolve(cwd, backup)
  const log = (outcome) =>
    appendFileSync(
      path.join(path.dirname(folder), LOG_FILE),
      `- ${now.toISOString()} ${path.basename(folder)}: ${outcome}\n`,
      { mode: OWNER_ONLY },
    )

  try {
    const info = JSON.parse(readFileSync(path.join(folder, INFO_FILE), "utf8"))
    const dump = readFileSync(path.join(folder, DATA_FILE), "utf8")
    checkDump(dump, info)
    checkMigration(info, lastMigration(cli))

    const counts = parseCounts(sql(restoreSql(dump, info.rows), cwd))
    const wrong = Object.entries(info.rows)
      .filter(([table, count]) => counts[table] !== count)
      .map(([table, count]) => `${table} ${counts[table] ?? NONE}/${count}`)
    if (wrong.length) throw new Error(`Rows are missing: ${wrong.join(", ")}`)

    await restoreFiles({
      files: info.files,
      folder,
      storage: storageFiles({ ...localApi(cli), fetch }),
    })

    const rows = Object.values(info.rows).reduce(
      (sum, count) => sum + count,
      NONE,
    )
    log(
      `restored, ${rows} rows in ${Object.keys(info.rows).length} tables and ${info.files.length} files`,
    )
    return { rows, files: info.files.length, info }
  } catch (error) {
    const [reason] = error.message.split("\n")
    log(`failed, ${reason}`)
    throw error
  }
}

/**
 * Runs SQL on the local stack's database, as its superuser: the accounts'
 * tables belong to Supabase Auth.
 *
 * @param {string} input
 * @param {string} cwd
 */
export function localSql(input, cwd) {
  const [, projectId] =
    readFileSync(path.join(cwd, CONFIG), "utf8").match(PROJECT_ID) ?? []
  if (!projectId) throw new Error(`No project_id in ${CONFIG}`)
  return runSql(
    "docker",
    [
      "exec",
      "-i",
      `supabase_db_${projectId}`,
      "psql",
      ...["-U", "supabase_admin", "-d", "postgres"],
      ...["-v", "ON_ERROR_STOP=1", "-X", "-q", "-A", "-t", "-F", SEPARATOR],
    ],
    { input, encoding: "utf8", stdio: "pipe" },
  )
}

// Postgres says what went wrong on one line; those after it may quote a row.
function runSql(...command) {
  try {
    return execFileSync(...command)
  } catch (error) {
    const [reason] = String(error.stderr ?? "").match(SQL_ERROR) ?? []
    throw reason ? new Error(reason, { cause: error }) : error
  }
}

function checkDump(dump, info) {
  const counts = countRows(dump)
  const isSame = Object.entries(info.rows).every(
    ([table, count]) => counts[table] === count,
  )
  if (!isComplete(dump) || !isSame) {
    throw new Error(`${DATA_FILE} is not the one the backup was made with`)
  }
}

function checkMigration({ migration }, local) {
  if (migration && (!local || local < migration)) {
    throw new Error(
      `The local database stops at migration ${local}, the backup at ${migration}: get the newer migrations and run supabase db reset`,
    )
  }
}

// One transaction: a restore that fails leaves the local data as it was. The
// tables are emptied with triggers off, as the dump itself loads. CASCADE also
// empties those that refer to them and the backup lacks: the local Supabase may
// have internal tables that the hosted one doesn't.
function restoreSql(dump, rows) {
  const tables = Object.keys(rows)
  const quoted = tables.map((table) =>
    table
      .split(".")
      .map((name) => `"${name}"`)
      .join("."),
  )
  return `${missingTablesCheck(quoted)}
begin;
set session_replication_role = replica;
set client_min_messages = warning;
truncate ${quoted.join(", ")} cascade;
${dump}
do $$
begin
  if to_regclass('cron.job') is not null then
    perform cron.alter_job(jobid, active := false) from cron.job;
  end if;
  if to_regclass('vault.secrets') is not null then
    delete from vault.secrets where name = 'project_url';
  end if;
end;
$$;
${tables
  .map(
    (table, i) =>
      `select '${COUNTED}', '${table}', count(*) from ${quoted[i]};`,
  )
  .join("\n")}
commit;
`
}

// Supabase's own tables come with its version, not with the migrations.
function missingTablesCheck(tables) {
  const names = tables.map((table) => `'${table}'`).join(", ")
  return `do $$
declare
  missing text;
begin
  select string_agg(name, ', ') into missing
  from unnest(array[${names}]) as name
  where to_regclass(name) is null;
  if missing is not null then
    raise exception 'The local Supabase has no %. If it is older than the hosted one, run supabase link, supabase stop and supabase start', missing;
  end if;
end;
$$;`
}

function parseCounts(output) {
  return Object.fromEntries(
    output
      .split("\n")
      .map((line) => line.split(SEPARATOR))
      .filter(([mark]) => mark === COUNTED)
      .map(([, table, count]) => [table, Number(count)]),
  )
}

async function restoreFiles({ files, folder, storage }) {
  for (const { bucket, name, type, sha256 } of files) {
    const content = readFileSync(path.join(folder, filePath(bucket, name)))
    await storage.write(bucket, name, content, type)
    const stored = await storage.read(bucket, name)
    if (!stored || fingerprint(stored) !== sha256) {
      throw new Error(`${bucket}/${name} is not as it was saved`)
    }
  }
}
