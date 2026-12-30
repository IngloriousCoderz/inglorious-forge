import { localeOfPath } from "./locale-of-path.js"

const PLURAL = /_(zero|one|two|few|many|other)$/
const ORDINAL = /_ordinal$/
const PLACEHOLDER = /{{-?\s*([^\s,}]+)/g

/**
 * @typedef {import('../types/test').CatalogueProblemsOptions} CatalogueProblemsOptions
 */

/**
 * What is wrong with an app's catalogues, one line per problem: keys that are
 * missing or not in the default locale, placeholders that differ from its own,
 * and plural forms the language needs. Empty when all is well, so a test can
 * expect `[]`.
 * @param {Record<string, unknown>} catalogues - From an eager glob, or by locale.
 * @param {CatalogueProblemsOptions} [options]
 * @returns {string[]}
 */
export function catalogueProblems(catalogues, { defaultLocale } = {}) {
  const texts = Object.fromEntries(
    Object.entries(catalogues).map(([path, entry]) => [
      localeOfPath(path),
      textsOf(path, entry),
    ]),
  )
  const [firstLocale] = Object.keys(texts)
  const referenceLocale = defaultLocale ?? firstLocale
  if (!texts[referenceLocale]) {
    throw new Error(`No catalogue for the default locale "${referenceLocale}"`)
  }

  const plurals = pluralStems(Object.values(texts))
  const reference = messagesOf(texts[referenceLocale], plurals)

  return Object.entries(texts).flatMap(([locale, entries]) => {
    const messages = messagesOf(entries, plurals)
    return [
      ...keyProblems(messages, reference),
      ...placeholderProblems(messages, reference),
      ...pluralProblems(messages, locale),
    ].map((problem) => `${locale}: ${problem}`)
  })
}

function textsOf(path, entry) {
  if (typeof entry === "function") {
    throw new TypeError(
      `"${path}" is not loaded: pass \`{ eager: true }\` to import.meta.glob`,
    )
  }
  return flatten(entry.default ?? entry)
}

function flatten(node, prefix = "") {
  return Object.entries(node).flatMap(([key, value]) =>
    value && typeof value === "object"
      ? flatten(value, `${prefix}${key}.`)
      : [[prefix + key, String(value)]],
  )
}

// Every plural has an `_other`: without one, `step_one` is just a key.
function pluralStems(catalogues) {
  return new Set(
    catalogues
      .flat()
      .filter(([key]) => key.endsWith("_other"))
      .map(([key]) => key.replace(PLURAL, "")),
  )
}

/** The texts by message: a plural is one, whatever forms it has. */
function messagesOf(texts, plurals) {
  const messages = new Map()
  for (const [key, text] of texts) {
    const stem = key.replace(PLURAL, "")
    const isPlural = stem !== key && plurals.has(stem)
    const name = isPlural ? stem : key
    const message = messages.get(name) ?? {
      forms: new Set(),
      hasPlainText: false,
      placeholders: new Set(),
    }
    if (isPlural) message.forms.add(key.slice(stem.length + "_".length))
    else message.hasPlainText = true
    for (const [, placeholder] of text.matchAll(PLACEHOLDER)) {
      message.placeholders.add(placeholder)
    }
    messages.set(name, message)
  }
  return messages
}

function keyProblems(messages, reference) {
  return [
    ...[...reference.keys()]
      .filter((name) => !messages.has(name))
      .map((name) => `"${name}" is missing`),
    ...[...messages.keys()]
      .filter((name) => !reference.has(name))
      .map((name) => `"${name}" is not in the default locale`),
  ]
}

function placeholderProblems(messages, reference) {
  return [...messages].flatMap(([name, { placeholders }]) => {
    const expected = reference.get(name)?.placeholders
    if (!expected || !placeholders.symmetricDifference(expected).size) return []
    return `"${name}" has ${list(placeholders)} instead of ${list(expected)}`
  })
}

// i18next falls back to the key with no suffix, so a text there is enough.
function pluralProblems(messages, locale) {
  return [...messages].flatMap(([name, { forms, hasPlainText }]) => {
    if (!forms.size || hasPlainText) return []
    const type = ORDINAL.test(name) ? "ordinal" : "cardinal"
    return new Intl.PluralRules(locale, { type })
      .resolvedOptions()
      .pluralCategories.filter((form) => !forms.has(form))
      .map((form) => `"${name}" lacks the plural "_${form}"`)
  })
}

function list(placeholders) {
  if (!placeholders.size) return "no placeholders"
  return [...placeholders]
    .toSorted()
    .map((name) => `{{${name}}}`)
    .join(", ")
}
