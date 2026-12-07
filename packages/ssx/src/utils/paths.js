/**
 * A page's path as the site links it: with `trailingSlash`, ending in a slash, as hosts
 * that serve each page from its folder (`/about/index.html`) answer it without a redirect.
 *
 * @param {string} path - The page's path, such as `/about`.
 * @param {{ trailingSlash?: boolean }} [options] - The site's options.
 * @returns {string} The path to link, such as `/about/`.
 */
export function formatPagePath(path, { trailingSlash = false } = {}) {
  if (!trailingSlash || path.endsWith("/")) return path
  return `${path}/`
}
