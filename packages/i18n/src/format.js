const DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * `Intl` formatters in the active locale. Creating one is slow and a render
 * may need many, so each is kept by locale and options.
 * @param {() => string} currentLocale
 */
export function createFormatters(currentLocale) {
  const formatters = new Map()

  return {
    formatNumber(value, options) {
      return formatterFor(Intl.NumberFormat, options).format(value)
    },

    formatDate(value, options) {
      // A day with no time is midnight UTC to `Date`: read in a time zone west
      // of it, it would be the day before.
      const isDay = typeof value === "string" && DAY.test(value)
      return formatterFor(
        Intl.DateTimeFormat,
        isDay ? { ...options, timeZone: "UTC" } : options,
      ).format(new Date(value))
    },
  }

  function formatterFor(Formatter, options) {
    const locale = currentLocale()
    const key = JSON.stringify([Formatter.name, locale, options])
    if (!formatters.has(key)) {
      formatters.set(key, new Formatter(locale, options))
    }
    return formatters.get(key)
  }
}
