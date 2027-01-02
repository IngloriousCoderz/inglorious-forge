import { createHash } from "node:crypto"

const NOT_FOUND = 404
const BAD_REQUEST = 400

/**
 * The files of a project's Storage, read and written with its service role key.
 *
 * @param {{ url: string, key: string, fetch?: typeof globalThis.fetch }} options
 */
export function storageFiles({ url, key, fetch = globalThis.fetch }) {
  const headers = { Authorization: `Bearer ${key}`, apikey: key }
  const address = (bucket, name) =>
    `${url}/storage/v1/object/${[bucket, ...name.split("/")]
      .map(encodeURIComponent)
      .join("/")}`

  return {
    /** The file's content, or `null` when it no longer exists. */
    async read(bucket, name) {
      const response = await fetch(address(bucket, name), { headers })
      if (response.ok) return Buffer.from(await response.arrayBuffer())
      const answer = await response.text()
      if (isMissing(response.status, answer)) return null
      throw new Error(`Could not read ${bucket}/${name}: ${answer}`)
    },

    async write(bucket, name, content, type) {
      const response = await fetch(address(bucket, name), {
        method: "POST",
        headers: {
          ...headers,
          "x-upsert": "true",
          ...(type && { "Content-Type": type }),
        },
        body: content,
      })
      if (response.ok) return
      throw new Error(
        `Could not write ${bucket}/${name}: ${await response.text()}`,
      )
    },
  }
}

export function fingerprint(content) {
  return createHash("sha256").update(content).digest("hex")
}

// Storage answers 400 to a missing file, with the 404 in the body.
function isMissing(status, answer) {
  return (
    status === NOT_FOUND ||
    (status === BAD_REQUEST && answer.includes(`"${NOT_FOUND}"`))
  )
}
