import fs from "fs"
import path from "path"

import { ID_TOKEN_PROVIDERS, SUPABASE_PROVIDERS } from "./auth.js"

const AUTH_CONFIG = `
[auth.email]
enable_confirmations = true

[auth.email.template.confirmation]
subject = "Your confirmation code"
content_path = "./supabase/templates/confirmation.html"

[auth.email.template.magic_link]
subject = "Your sign-in code"
content_path = "./supabase/templates/magic_link.html"

[auth.email.template.recovery]
subject = "Your password reset code"
content_path = "./supabase/templates/recovery.html"
`

// Off until its keys are in supabase/.env, kept out of git: turned on, the
// app shows its button. Google's and Apple's ID tokens are checked against
// their client IDs, listed with commas: Google's web and iOS clients, Apple's
// Services ID and the app's bundle ID.
function providerConfig(method) {
  const name = SUPABASE_PROVIDERS[method]
  const env = `SUPABASE_AUTH_EXTERNAL_${name.toUpperCase()}`
  return `
[auth.external.${name}]
enabled = false
client_id = "env(${env}_CLIENT_ID)"
secret = "env(${env}_SECRET)"
`
}

// Where a redirect may come back to, the dev server and the native app, and
// the profile's linking of providers to the account.
function providersAuthConfig({ hasRedirects, appId }) {
  const urls = ["http://localhost:*/**", ...(appId ? [`${appId}://**`] : [])]
  const redirects = hasRedirects
    ? `additional_redirect_urls = ${JSON.stringify(urls).replaceAll(",", ", ")}\n`
    : ""
  return `
[auth]
${redirects}enable_manual_linking = true
`
}

const DEV_PORT = 5173
const DEV_PORTS = 10

// The dev server's address: passkeys need a secure context, which localhost is.
// Supabase matches origins exactly, so each port Vite tries is listed.
const devOrigins = Array.from(
  { length: DEV_PORTS },
  (_, i) => `  "http://localhost:${DEV_PORT + i}",`,
).join("\n")

const passkeyConfig = (appName) => `
[auth.passkey]
enabled = true

[auth.webauthn]
rp_display_name = ${JSON.stringify(appName)}
rp_id = "localhost"
# Matched exactly, with no wildcards: the ports Vite tries when 5173 is taken.
rp_origins = [
${devOrigins}
]
`

/**
 * Writes what `supabase init` would, so `supabase start` works right away:
 * a config.toml holding only what differs from the CLI's defaults, and the
 * .gitignore for the CLI's local state.
 *
 * @param {string} targetDir
 * @param {{ auth: boolean, authMethods?: string[], appName?: string, appId?: string | null }} options
 */
export function addSupabaseConfig(
  targetDir,
  { auth, authMethods = [], appName = "", appId = null },
) {
  const providers = Object.keys(SUPABASE_PROVIDERS).filter((provider) =>
    authMethods.includes(provider),
  )
  const hasRedirects = providers.some(
    (provider) => !ID_TOKEN_PROVIDERS.includes(provider),
  )
  const dir = path.join(targetDir, "supabase")
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(
    path.join(dir, "config.toml"),
    `# Settings left out keep the Supabase CLI's defaults.
project_id = "${path.basename(targetDir)}"
${providers.length ? providersAuthConfig({ hasRedirects, appId }) : ""}${auth ? AUTH_CONFIG : ""}${providers.map(providerConfig).join("")}${authMethods.includes("passkey") ? passkeyConfig(appName) : ""}`,
  )
  fs.writeFileSync(
    path.join(dir, ".gitignore"),
    `.branches\n.temp\n${providers.length ? ".env\n" : ""}`,
  )
}
