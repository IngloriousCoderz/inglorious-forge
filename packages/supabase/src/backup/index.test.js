import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { countRows, readRows } from "./dump.js"
import { backUp } from "./index.js"
import { restore } from "./restore.js"

const REF = "abcdefghijklmnop"
const NOW = new Date("2027-01-02T09:30:00.123Z")
const NAME = `${REF}-2027-01-02T09-30-00Z`
const MIGRATION = "20270102100000"
const PERMISSIONS = 0o777
const DUMP = String.raw`SET session_replication_role = replica;

COPY "auth"."users" ("id", "email") FROM stdin;
u1	ada@example.com
u2	\N
\.

COPY "public"."notes" ("id", "text") FROM stdin;
\.

COPY "storage"."objects" ("bucket_id", "name", "metadata") FROM stdin;
avatars	u1/a b.png	{"mimetype": "image/png"}
avatars	u1/gone.png	\N
bundles	1.zip	{"mimetype": "application/zip"}
\.

RESET ALL;
`

describe("backup", () => {
  let root, cwd, folder, stored, migration, dump

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "inglorious-supabase-test-"))
    cwd = path.join(root, "app")
    folder = path.join(root, "backups")
    mkdirSync(path.join(cwd, "supabase", ".temp"), { recursive: true })
    writeFileSync(path.join(cwd, "supabase", ".temp", "project-ref"), REF)
    stored = {
      "avatars/u1/a%20b.png": "photo",
      "bundles/1.zip": "bundle",
    }
    migration = MIGRATION
    dump = DUMP
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  const cli = vi.fn((args) => {
    if (args[1] === "dump") writeFileSync(args.at(-1), dump)
    if (args[1] === "query") {
      return JSON.stringify({ rows: [{ version: migration }] })
    }
    if (args[0] === "projects") {
      return JSON.stringify([
        { name: "service_role", type: "legacy", api_key: "key" },
      ])
    }
    if (args[0] === "status") {
      return JSON.stringify({
        API_URL: "http://127.0.0.1:54321",
        SERVICE_ROLE_KEY: "local-key",
      })
    }
    return ""
  })

  const fetch = vi.fn(async (url, { method, body } = {}) => {
    const [, name] = url.split("/storage/v1/object/")
    if (method === "POST") {
      stored[name] = body.toString()
      return new Response("{}")
    }
    return name in stored
      ? new Response(stored[name])
      : new Response('{"statusCode":"404","error":"not_found"}', {
          status: 400,
        })
  })

  const save = (options) =>
    backUp({ folder, cwd, cli, fetch, now: NOW, ...options })

  const allRows = () => "restored|auth.users|2\nrestored|public.notes|0\n"
  const sqlOf = (output) => vi.fn(() => output)
  const load = (options) =>
    restore({
      backup: path.join(folder, NAME),
      cwd,
      cli,
      fetch,
      sql: sqlOf(`${allRows()}restored|storage.objects|3\n`),
      now: NOW,
      ...options,
    })
  const log = () => readFileSync(path.join(folder, "restore-log.md"), "utf8")

  it("saves the linked project's data and files, for the owner's eyes only", async () => {
    const { path: saved, info } = await save()

    expect(saved).toBe(path.join(folder, NAME))
    expect(readFileSync(path.join(saved, "data.sql"), "utf8")).toBe(DUMP)
    expect(
      readFileSync(
        path.join(saved, "files", "avatars", "u1%2Fa%20b.png"),
        "utf8",
      ),
    ).toBe("photo")
    expect(info).toMatchObject({
      source: REF,
      createdAt: NOW.toISOString(),
      migration: MIGRATION,
      rows: { "auth.users": 2, "public.notes": 0, "storage.objects": 3 },
      missing: ["avatars/u1/gone.png"],
    })
    expect(info.files.map(({ name }) => name)).toEqual(["u1/a b.png", "1.zip"])
    expect(cli).toHaveBeenCalledWith(
      expect.arrayContaining(["dump", `--remote=${REF}`]),
    )
    expect(statSync(saved).mode & PERMISSIONS).toBe(0o700)
    expect(statSync(path.join(saved, "data.sql")).mode & PERMISSIONS).toBe(
      0o600,
    )
  })

  it("saves only the files of the buckets named", async () => {
    const { info } = await save({ buckets: ["avatars"] })

    expect(info.files.map(({ bucket }) => bucket)).toEqual(["avatars"])
  })

  it("keeps the latest copies, and deletes nothing else", async () => {
    const mkcopy = (name) => {
      mkdirSync(path.join(folder, name), { recursive: true })
      writeFileSync(path.join(folder, name, "backup.json"), "{}")
    }
    mkcopy(`${REF}-2026-12-30T09-30-00Z`)
    mkcopy(`${REF}-2026-12-31T09-30-00Z`)
    mkcopy("otherproject-2026-12-30T09-30-00Z")
    mkcopy(`${REF}-before-the-round`)

    const { deleted } = await save({ keep: 2 })

    expect(deleted).toEqual([`${REF}-2026-12-30T09-30-00Z`])
    expect(readdirSync(folder).sort()).toEqual([
      `${REF}-2026-12-31T09-30-00Z`,
      NAME,
      `${REF}-before-the-round`,
      "otherproject-2026-12-30T09-30-00Z",
    ])
  })

  it("leaves nothing behind when it fails, older copies aside", async () => {
    dump = DUMP.slice(0, -20)

    await expect(save({ keep: 1 })).rejects.toThrow("cut short")
    expect(readdirSync(folder)).toEqual([])
  })

  it("refuses a folder in a git repository", async () => {
    execFileSync("git", ["init", "-q", cwd])

    await expect(save({ folder: "backups" })).rejects.toThrow("git repository")
    expect(existsSync(path.join(cwd, "backups"))).toBe(false)
  })

  it("restores into the local stack and logs the date and outcome", async () => {
    await save()
    stored = {}
    const sql = sqlOf(`${allRows()}restored|storage.objects|3\n`)

    expect(await load({ sql })).toMatchObject({ rows: 5, files: 2 })

    const [input] = sql.mock.calls[0]
    expect(input).toContain(
      'truncate "auth"."users", "public"."notes", "storage"."objects" cascade;',
    )
    expect(input).toContain(DUMP)
    expect(stored).toEqual({
      "avatars/u1/a%20b.png": "photo",
      "bundles/1.zip": "bundle",
    })
    const writes = fetch.mock.calls.filter(([, { method }]) => method)
    expect(
      writes.every(([url]) => url.startsWith("http://127.0.0.1:54321/")),
    ).toBe(true)
    expect(log()).toBe(
      `- ${NOW.toISOString()} ${NAME}: restored, 5 rows in 3 tables and 2 files\n`,
    )
  })

  it("keeps a restored copy from reaching the people in it", async () => {
    await save()
    const sql = sqlOf(`${allRows()}restored|storage.objects|3\n`)
    await load({ sql })

    const [input] = sql.mock.calls[0]
    expect(input).toContain("cron.alter_job(jobid, active := false)")
    expect(input).toContain("delete from vault.secrets")
  })

  it("looks for the tables the local stack lacks before it empties any", async () => {
    await save()
    const sql = sqlOf(`${allRows()}restored|storage.objects|3\n`)
    await load({ sql })

    const [input] = sql.mock.calls[0]
    const [check] = input.split("truncate")
    expect(check).toContain("to_regclass(name) is null")
    expect(check).toContain(`'"public"."notes"'`)
  })

  it("fails, and logs it, when rows are missing", async () => {
    await save()

    await expect(
      load({ sql: sqlOf(`${allRows()}restored|storage.objects|1\n`) }),
    ).rejects.toThrow("storage.objects 1/3")
    expect(log()).toContain(": failed, Rows are missing: storage.objects 1/3")
  })

  it("leaves the local data alone when the backup can't be trusted", async () => {
    await save()
    const sql = sqlOf("")
    migration = "20260101000000"
    await expect(load({ sql })).rejects.toThrow("supabase db reset")

    migration = MIGRATION
    const file = path.join(folder, NAME, "data.sql")
    writeFileSync(file, DUMP.replace("u2\t\\N\n", ""))
    await expect(load({ sql })).rejects.toThrow("not the one")
    expect(sql).not.toHaveBeenCalled()
  })
})

describe("reading a dump", () => {
  it("counts the rows of each table, empty ones included", () => {
    expect(countRows(DUMP)).toEqual({
      "auth.users": 2,
      "public.notes": 0,
      "storage.objects": 3,
    })
  })

  it("reads nulls and escaped characters", () => {
    const dump = String.raw`COPY "public"."notes" ("id", "text") FROM stdin;
1	a\tb\\n
2	\N
\.
`
    expect(readRows(dump, "public.notes")).toEqual([
      { id: "1", text: "a\tb\\n" },
      { id: "2", text: null },
    ])
  })
})
