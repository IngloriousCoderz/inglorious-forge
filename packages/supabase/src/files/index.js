import { sessionUser } from "../session/index.js"

const ID_BYTES = 16
const HEX = 16
const HEX_DIGITS = 2

/**
 * The files of the signed-in user in a public Storage bucket, such as their
 * photo: each user's sit in a folder named after their id, which `eraseUser`
 * deletes, under names nobody can guess. The bucket's policies must let people
 * insert, select and delete only in their own folder.
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {string} bucket
 * @returns {import("../../types/index.js").UserFiles}
 */
export function userFiles(client, bucket) {
  const storage = () => client.storage.from(bucket)

  return {
    async upload(file) {
      const user = await sessionUser(client)
      if (!user) throw new Error("Not signed in")
      const path = `${user.id}/${randomName()}${extensionOf(file)}`
      const { error } = await storage().upload(path, file, {
        contentType: file.type,
      })
      if (error) throw error
      return path
    },

    async remove(path) {
      const { error } = await storage().remove([path])
      if (error) throw error
    },

    url(path) {
      return path ? storage().getPublicUrl(path).data.publicUrl : null
    },
  }
}

function extensionOf(file) {
  const [, subtype] = file.type.match(/^\w+\/(\w+)/) ?? []
  return subtype ? `.${subtype}` : ""
}

// Not crypto.randomUUID(), which a page without HTTPS doesn't have, such as the
// dev server's on a phone.
function randomName() {
  return Array.from(crypto.getRandomValues(new Uint8Array(ID_BYTES)), (byte) =>
    byte.toString(HEX).padStart(HEX_DIGITS, "0"),
  ).join("")
}
