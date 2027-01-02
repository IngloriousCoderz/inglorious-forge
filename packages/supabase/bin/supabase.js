#!/usr/bin/env node
import process from "node:process"
import { parseArgs } from "node:util"

import { backUp } from "../src/backup/index.js"
import { restore } from "../src/backup/restore.js"
import { pinEdgeImports } from "../src/edge-imports/index.js"
import { pushEmailTemplates } from "../src/email-templates/index.js"
import { pushFunctionSecrets, pushVaultSecrets } from "../src/secrets/index.js"

const USAGE = `Usage: inglorious-supabase <command>

  vault              Store the project's URL and service role key in Vault,
                     so the database can call its Edge Functions
  secrets [NAME...]  Set Edge Function secrets from supabase/functions/.env,
                     all or the ones named, and check that they arrived
  email-templates    Send the email templates and subjects in
                     supabase/config.toml to the linked project, and none of
                     its other settings
  edge-imports       Point the Edge Functions' imports of
                     @inglorious/supabase/edge at the installed version
  backup <folder>    Save a copy of the linked project's data and files in a
                     new folder of <folder>, outside any git repository
                       --keep <n>        keep only the latest n copies
                       --bucket <name>   save only this bucket; repeatable
                       --local           copy the local stack instead
  restore <backup>   Replace the local stack's data and files with a backup's,
                     check them, and log the outcome next to the backup
                       --yes             confirm: local data is lost`

const FIRST_ARGUMENT = 2
const SUCCESS = 0
const FAILURE = 1
const NONE = 0

const [command, ...args] = process.argv.slice(FIRST_ARGUMENT)

try {
  if (command === "vault") {
    const { ref, names } = pushVaultSecrets()
    console.log(`Vault set for ${ref}: ${names.join(", ")}`)
  } else if (command === "secrets") {
    const { ref, results } = pushFunctionSecrets({ names: args })
    for (const { name, isSame } of results) {
      console.log(`${isSame ? "ok  " : "DIFF"} ${name}`)
    }
    console.log(
      `Secrets pushed to ${ref}. Deploy functions for code changes to run.`,
    )
    if (results.some(({ isSame }) => !isSame)) process.exitCode = FAILURE
  } else if (command === "email-templates") {
    const { ref, names } = pushEmailTemplates()
    console.log(`Email templates for ${ref}: ${names.join(", ")}`)
  } else if (command === "edge-imports") {
    const { range, files } = pinEdgeImports()
    for (const file of files) console.log(`pinned ${file}`)
    console.log(`Edge Functions import @inglorious/supabase@${range}.`)
  } else if (command === "backup") {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        keep: { type: "string" },
        bucket: { type: "string", multiple: true },
        local: { type: "boolean" },
      },
    })
    const [folder] = positionals
    if (!folder)
      throw new Error("Say where to keep the backup: backup <folder>")
    const keep = values.keep === undefined ? undefined : Number(values.keep)
    if (keep !== undefined && !(Number.isInteger(keep) && keep > NONE)) {
      throw new Error("--keep takes a whole number, from 1")
    }
    const { path, info, deleted } = await backUp({
      folder,
      keep,
      buckets: values.bucket,
      isLocal: values.local,
    })
    for (const name of info.missing) console.log(`missing ${name}`)
    for (const name of deleted) console.log(`deleted ${name}`)
    console.log(
      `Saved ${path}: ${info.rows["auth.users"] ?? NONE} accounts, ${info.files.length} files.`,
    )
  } else if (command === "restore") {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { yes: { type: "boolean" } },
    })
    const [backup] = positionals
    if (!backup) throw new Error("Say which backup: restore <backup>")
    if (!values.yes) {
      throw new Error(
        "This replaces all the data and files of the local stack: add --yes to confirm",
      )
    }
    const { rows, files } = await restore({ backup })
    console.log(`Restored and checked ${rows} rows and ${files} files.
The local stack now holds real people's data, with its cron jobs off and its
database unable to call Edge Functions. When done, delete
it all with supabase stop --no-backup, then supabase start.`)
  } else {
    console.log(USAGE)
    process.exitCode = command ? FAILURE : SUCCESS
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = FAILURE
}
