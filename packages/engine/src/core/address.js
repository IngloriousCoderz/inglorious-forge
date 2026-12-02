// What a game is playing kept in the page's address, `/level-2?tank=base&seed=3`, so
// it can be shared as a link and a reload goes back to it: a page as the last segment
// of the path, settings in the query. Only noted, with `replaceState`, so Back does
// not step through every change. Outside a browser, reads give their fallbacks and
// notes do nothing.

const LAST = -1
const NONE = 0
const FROM_START = 0

/** The last segment of the address's path, `/level-2` → "level-2", "" at the root. */
export function pageInAddress() {
  return globalThis.location?.pathname.split("/").at(LAST) ?? ""
}

/** The value under `key` in the address's query, if it is one of `choices`, else `fallback`. */
export function choiceInAddress(key, choices, fallback) {
  const value = query().get(key)
  return choices.includes(value) ? value : fallback
}

/** The whole number above zero under `key` in the address's query, else `fallback`. */
export function countInAddress(key, fallback) {
  const number = Number(query().get(key))
  return Number.isInteger(number) && number > NONE ? number : fallback
}

/** Notes `values` in the address's query, without reloading or adding to the history. */
export function noteInAddress(values) {
  const address = query()
  for (const [key, value] of Object.entries(values)) address.set(key, value)
  replaceAddress(globalThis.location?.pathname, address)
}

/**
 * Notes `page` as the last segment of the address's path, in place of the one there,
 * but only if that is the root or one of `pages`: where the game is served from a
 * file (`/html/123/index.html`, as on itch.io), the path is left alone, since a
 * reload would not find it.
 */
export function notePageInAddress(page, pages) {
  const pathname = globalThis.location?.pathname ?? ""
  const segments = pathname.split("/")
  if (!["", ...pages].includes(segments.at(LAST))) return
  replaceAddress([...segments.slice(FROM_START, LAST), page].join("/"), query())
}

function query() {
  return new URLSearchParams(globalThis.location?.search ?? "")
}

function replaceAddress(pathname, query) {
  if (!globalThis.history?.replaceState) return
  const search = query.size ? `?${query}` : ""
  globalThis.history.replaceState(
    null,
    "",
    `${pathname}${search}${globalThis.location.hash}`,
  )
}
