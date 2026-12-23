/**
 * The signed-in user as this device's session holds it, or `null` when no one
 * is signed in. Unlike `auth.getUser()`, it asks the Auth server nothing, so
 * requests that need the user don't queue behind each other's round trip:
 * Row Level Security still checks the token on every query. A session that
 * can't be refreshed, such as offline, throws its error.
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @returns {Promise<import("@supabase/supabase-js").User | null>}
 */
export async function sessionUser(client) {
  const { data, error } = await client.auth.getSession()
  if (error) throw error
  return data.session?.user ?? null
}
