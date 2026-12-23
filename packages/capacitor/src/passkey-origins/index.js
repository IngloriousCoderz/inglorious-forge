import process from "node:process"

import { readSettings } from "../config.js"

/**
 * The origins a WebAuthn server, such as Supabase Auth, must accept for the
 * app's passkeys: the website's for the web and iOS, and on Android one for
 * each signing key in `native.android.sha256`.
 *
 * @param {{ root?: string, env?: NodeJS.ProcessEnv }} [options]
 * @returns {Promise<string[]>}
 */
export async function passkeyOrigins({
  root = process.cwd(),
  env = process.env,
} = {}) {
  const { passkeyDomains, android } = await readSettings(root, env)
  return [
    ...passkeyDomains.map((domain) => `https://${domain}`),
    ...android.sha256.map(
      (fingerprint) => `android:apk-key-hash:${apkKeyHash(fingerprint)}`,
    ),
  ]
}

function apkKeyHash(fingerprint) {
  return Buffer.from(fingerprint.replaceAll(":", ""), "hex").toString(
    "base64url",
  )
}
