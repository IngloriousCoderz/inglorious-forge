import { describe, expect, it } from "vitest"

import { catalogueProblems } from "./test.js"

const en = {
  hello: "Hello, {{name}}",
  due: "Due {{date, datetime}}",
  list: { event_one: "One event", event_other: "{{count}} events" },
}
const it_ = {
  hello: "Ciao, {{ name }}",
  due: "Scade {{date, datetime}}",
  list: {
    event_one: "{{count}} evento",
    event_many: "{{count}} di eventi",
    event_other: "{{count}} eventi",
  },
}

describe("catalogueProblems", () => {
  it("finds none in complete catalogues, whatever plurals each needs", () => {
    expect(catalogueProblems({ en, it: it_ })).toEqual([])
  })

  it("takes what an eager glob returns", () => {
    const catalogues = {
      "./locales/en.json": { default: en },
      "./locales/it.json": { default: { ...it_, hello: undefined } },
    }
    expect(catalogueProblems(catalogues, { defaultLocale: "en" })).toEqual([
      'it: "hello" has no placeholders instead of {{name}}',
    ])
  })

  it("reports missing and unknown keys", () => {
    const { due, ...rest } = it_
    expect(catalogueProblems({ en, it: { ...rest, dua: due } })).toEqual([
      'it: "due" is missing',
      'it: "dua" is not in the default locale',
    ])
  })

  it("reports placeholders that differ", () => {
    expect(
      catalogueProblems({ en, it: { ...it_, hello: "Ciao, {{nome}}" } }),
    ).toEqual(['it: "hello" has {{nome}} instead of {{name}}'])
  })

  it("reports the plurals a language lacks, the default locale's too", () => {
    const list = { event_other: "{{count}} events" }
    expect(catalogueProblems({ en: { ...en, list }, it: it_ })).toEqual([
      'en: "list.event" lacks the plural "_one"',
    ])
    expect(catalogueProblems({ en, it: { ...it_, list } })).toEqual([
      'it: "list.event" lacks the plural "_one"',
      'it: "list.event" lacks the plural "_many"',
    ])
  })

  it("takes a text with no suffix for any plural", () => {
    const list = { event: "{{count}} eventi" }
    expect(catalogueProblems({ en: { list: en.list }, it: { list } })).toEqual(
      [],
    )
  })

  it("follows the ordinal rules for ordinals", () => {
    const place = { place_ordinal_one: "1st", place_ordinal_other: "nth" }
    expect(catalogueProblems({ en: place })).toEqual([
      'en: "place_ordinal" lacks the plural "_two"',
      'en: "place_ordinal" lacks the plural "_few"',
    ])
  })

  it("leaves keys that only look like plurals alone", () => {
    const steps = { step_one: "Choose", step_two: "Pay" }
    expect(catalogueProblems({ en: steps, it: steps })).toEqual([])
  })

  it("refuses catalogues it cannot compare", () => {
    expect(() =>
      catalogueProblems({ "./locales/en.json": () => Promise.resolve(en) }),
    ).toThrow("eager")
    expect(() => catalogueProblems({ en }, { defaultLocale: "fr" })).toThrow(
      '"fr"',
    )
  })
})
