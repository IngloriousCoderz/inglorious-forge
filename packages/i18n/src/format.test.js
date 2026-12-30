import { afterEach, describe, expect, it, vi } from "vitest"

import { createI18n } from "./index.js"

const resources = { en: { translation: {} }, it: { translation: {} } }

function setup() {
  vi.stubGlobal("navigator", { languages: ["en"] })
  return createI18n({ resources })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe("formatNumber", () => {
  it("follows the active locale", () => {
    const { formatNumber, i18next } = setup()
    expect(formatNumber(1234567.5)).toBe("1,234,567.5")
    i18next.changeLanguage("it")
    expect(formatNumber(1234567.5)).toBe("1.234.567,5")
  })

  it("takes Intl's options", () => {
    const { formatNumber } = setup()
    expect(formatNumber(3, { style: "currency", currency: "EUR" })).toBe(
      "€3.00",
    )
    expect(formatNumber(0.25, { style: "percent" })).toBe("25%")
  })

  it("creates each formatter once", () => {
    const { formatNumber } = setup()
    const create = vi.spyOn(Intl, "NumberFormat")
    formatNumber(1, { maximumFractionDigits: 1 })
    formatNumber(2, { maximumFractionDigits: 1 })
    formatNumber(2, { maximumFractionDigits: 2 })
    expect(create).toHaveBeenCalledTimes(2)
    create.mockRestore()
  })
})

describe("formatDate", () => {
  const options = { day: "numeric", month: "long" }

  it("takes a date, a timestamp or an ISO string, in the active locale", () => {
    const { formatDate, i18next } = setup()
    const date = new Date(2027, 2, 15, 12)
    expect(formatDate(date, options)).toBe("March 15")
    expect(formatDate(date.getTime(), options)).toBe("March 15")
    i18next.changeLanguage("it")
    expect(formatDate(date.toISOString(), options)).toBe("15 marzo")
  })

  it("keeps a day with no time on its day in any time zone", () => {
    vi.stubEnv("TZ", "America/New_York")
    const { formatDate } = setup()
    expect(new Date("2027-03-15").getDate()).toBe(14)
    expect(formatDate("2027-03-15", options)).toBe("March 15")
  })
})
