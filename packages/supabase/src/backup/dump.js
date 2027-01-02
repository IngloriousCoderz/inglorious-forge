const COPY =
  /^COPY "(?<schema>[^"]+)"\."(?<table>[^"]+)" \((?<columns>.*)\) FROM stdin;$/
const COPY_END = "\\."
const NULL = "\\N"
const ESCAPED = /\\(.)/g
const ESCAPES = { t: "\t", n: "\n", r: "\r", b: "\b", f: "\f", v: "\v" }
// What the Supabase CLI ends a dump with.
const DUMP_END = "RESET ALL;"

/**
 * How many rows a data dump, made with `supabase db dump --data-only
 * --use-copy`, holds of each table, empty ones included.
 *
 * @param {string} dump
 * @returns {Record<string, number>} By `schema.table`.
 */
export function countRows(dump) {
  const counts = {}
  readTables(dump, {
    onTable: ({ name }) => (counts[name] = 0),
    onRow: ({ name }) => counts[name]++,
  })
  return counts
}

/**
 * The rows a data dump holds of one table.
 *
 * @param {string} dump
 * @param {string} table Its `schema.table`.
 * @returns {Record<string, string | null>[]}
 */
export function readRows(dump, table) {
  const rows = []
  readTables(dump, {
    onRow({ name, columns }, line) {
      if (name !== table) return
      const values = line.split("\t").map(unescape)
      rows.push(
        Object.fromEntries(columns.map((column, i) => [column, values[i]])),
      )
    },
  })
  return rows
}

/**
 * Whether the dump reaches its end: one cut short still loads, without the
 * tables that are missing.
 *
 * @param {string} dump
 */
export function isComplete(dump) {
  return dump.trimEnd().endsWith(DUMP_END)
}

function readTables(dump, { onTable, onRow }) {
  let table = null
  for (const line of dump.split("\n")) {
    if (table) {
      if (line === COPY_END) table = null
      else onRow(table, line)
      continue
    }
    const match = line.match(COPY)?.groups
    if (!match) continue
    table = {
      name: `${match.schema}.${match.table}`,
      columns: match.columns
        .split(", ")
        .map((column) => column.replaceAll('"', "")),
    }
    onTable?.(table)
  }
}

function unescape(value) {
  if (value === NULL) return null
  return value.replace(ESCAPED, (_, char) => ESCAPES[char] ?? char)
}
