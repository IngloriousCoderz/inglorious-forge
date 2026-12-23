import { isNative } from "../../app/index.js"

/**
 * A storage for `withStorage` that survives the operating system clearing the
 * WebView's data: in a native app, Capacitor Preferences (`Preferences` from
 * `@capacitor/preferences`, given as `plugin`), answering with promises; in a
 * browser, `localStorage`, looked up at each call. It also serves as Supabase's `auth.storage`,
 * keeping the session there too.
 *
 * @param {{ plugin?: { get(options: { key: string }): Promise<{ value: string | null }>, set(options: { key: string, value: string }): Promise<void>, remove(options: { key: string }): Promise<void> } }} [config]
 *
 * @example
 * import { Preferences } from "@capacitor/preferences"
 * const preferences = createNativeStorage({ plugin: Preferences })
 * const types = {
 *   Settings: [Settings, withStorage(["theme"], { storage: () => preferences })],
 * }
 */
export function createNativeStorage({ plugin } = {}) {
  if (!plugin || !isNative()) {
    return {
      getItem: (key) => browserStorage()?.getItem(key) ?? null,
      setItem: (key, value) => browserStorage()?.setItem(key, value),
      removeItem: (key) => browserStorage()?.removeItem(key),
    }
  }

  return {
    getItem: async (key) => (await plugin.get({ key })).value,
    setItem: (key, value) => plugin.set({ key, value }),
    removeItem: (key) => plugin.remove({ key }),
  }
}

/**
 * A storage for secrets, such as a session's tokens: in a native app the
 * Keychain (iOS) or Keystore (Android), through `NativeBiometric` from
 * `@capgo/capacitor-native-biometric`, given as `plugin`; in a browser, which
 * has nothing safer, `localStorage`. Use it as `withStorage`'s storage or
 * Supabase's `auth.storage`.
 *
 * Only a key that isn't there reads as `null`. The plugin rejects for a
 * missing key and for a failed read alike, so a rejection is checked with
 * `isDataSaved`: a secret that is saved but couldn't be read rejects instead.
 * To Supabase, `null` means signed out, and a failed read must not sign
 * anyone out.
 *
 * Each key is read from the plugin once, then served from memory: Supabase
 * reads the session before every request, and on Android a StrongBox-backed
 * Keystore takes a while to decrypt it.
 *
 * @param {{ plugin?: { getData(options: { key: string }): Promise<{ value: string }>, setData(options: { key: string, value: string }): Promise<void>, deleteData(options: { key: string }): Promise<void>, isDataSaved(options: { key: string }): Promise<{ isSaved: boolean }> } }} [config]
 *
 * @example
 * import { NativeBiometric } from "@capgo/capacitor-native-biometric"
 * const secrets = createSecureStorage({ plugin: NativeBiometric })
 * createClient(url, key, { auth: { storage: secrets } })
 */
export function createSecureStorage({ plugin } = {}) {
  if (!plugin || !isNative()) return createNativeStorage()

  const values = new Map()

  function remember(key, value, write) {
    const promise = Promise.resolve(value)
    values.set(key, promise)
    return write().catch((error) => {
      forget(key, promise)
      throw error
    })
  }

  function forget(key, promise) {
    if (values.get(key) === promise) values.delete(key)
  }

  return {
    getItem(key) {
      if (values.has(key)) return values.get(key)
      const promise = readSecret(plugin, key)
      values.set(key, promise)
      promise.catch(() => forget(key, promise))
      return promise
    },
    setItem: (key, value) =>
      remember(key, value, () => plugin.setData({ key, value })),
    removeItem: (key) => remember(key, null, () => plugin.deleteData({ key })),
  }
}

async function readSecret(plugin, key) {
  try {
    return (await plugin.getData({ key })).value
  } catch (error) {
    // Unsure whether it's saved: a failure, not an absence.
    const { isSaved } = await plugin
      .isDataSaved({ key })
      .catch(() => ({ isSaved: true }))
    if (isSaved) throw error
    return null
  }
}

// Never Node's own localStorage: on a server it would be shared by every request.
function browserStorage() {
  return globalThis.window?.localStorage
}
