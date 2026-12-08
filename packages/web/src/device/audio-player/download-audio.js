/**
 * Downloads an audio file whole and returns a `blob:` URL to load into an
 * AudioPlayer: for a file behind a header the `<audio>` element can't send.
 * Whoever keeps the URL releases it with `URL.revokeObjectURL` once it's done.
 *
 * @param {string} url - The file.
 * @param {RequestInit} [init] - `fetch`'s options, such as `headers`.
 * @returns {Promise<string>} The `blob:` URL.
 */
export async function downloadAudio(url, init) {
  const response = await fetch(url, init)

  if (!response.ok) {
    throw new Error(
      `Audio could not be downloaded from ${url}: HTTP ${response.status}`,
    )
  }

  return URL.createObjectURL(await response.blob())
}
