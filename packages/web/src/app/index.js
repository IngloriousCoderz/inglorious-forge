export function isNative() {
  const capacitor = globalThis.Capacitor ?? globalThis.window?.Capacitor ?? null

  if (!capacitor) {
    return false
  }

  if (typeof capacitor.isNativePlatform === "function") {
    return capacitor.isNativePlatform()
  }

  if (typeof capacitor.getPlatform === "function") {
    return ["android", "ios"].includes(capacitor.getPlatform())
  }

  return capacitor.isNative === true
}

/**
 * A path of the app as a link others can open. In a browser, on the page's own
 * origin; in a native app, whose pages are on a local origin nobody else can
 * open, on `nativeOrigin`: the domain its App Links open, which a link to share
 * should use so that it opens the app for those who have it.
 *
 * @param {string} path An app path, such as `/jobs/1`.
 * @param {string} [nativeOrigin] Such as `https://example.com`; the Vite config
 *   of `@inglorious/create-app` makes it `import.meta.env.VITE_APP_URL` from
 *   `native.appLinks.domain`.
 * @returns {string} An absolute URL.
 *
 * @example
 * appUrl(`/jobs/${id}`, import.meta.env.VITE_APP_URL)
 */
export function appUrl(path, nativeOrigin) {
  const origin =
    (isNative() && nativeOrigin) || globalThis.location?.origin || nativeOrigin
  return `${origin ?? ""}${path}`
}
