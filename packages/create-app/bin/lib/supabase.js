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

const PROVIDERS_ENV_INTRO = `# Copy to supabase/.env, which config.toml reads when the local stack starts.
# The hosted project has its own keys, in the dashboard.
# Each provider also needs \`enabled = true\` in config.toml.
`

const WEB_CLIENT_IDS = {
  google: "The web client ID.",
  apple: "The Services ID.",
}
const MOBILE_CLIENT_IDS = {
  google: "The web and iOS client IDs, separated by a comma.",
  apple: "The Services ID and the app's bundle ID, separated by a comma.",
}

// Commented out, since an empty value would reach the hosted project too.
const FUNCTIONS_ENV_INTRO = `# Copy to supabase/functions/.env and uncomment only what you fill in: an empty
# value would be set on the hosted project too.
# These are real secrets: never commit them.
`
const PUSH_SECRETS = `# Pushes: the JSON of the Firebase service account's key, on one line.
# FCM_SERVICE_ACCOUNT=
`
const APPLE_SECRETS = `# The Sign in with Apple key, to revoke its tokens. The .p8 file's contents go on
# one line, with \\n between its lines.
# APPLE_TEAM_ID=
# APPLE_KEY_ID=
# APPLE_PRIVATE_KEY=
`

// Off until its keys are in supabase/.env, kept out of git: turned on, the
// app shows its button. Google's and Apple's ID tokens are checked against
// their client IDs, listed with commas: Google's web and iOS clients, Apple's
// Services ID and the app's bundle ID.
function providerConfig(method) {
  const name = SUPABASE_PROVIDERS[method]
  const env = providerEnv(method)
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
 * .gitignore for the CLI's local state. An .env.example lists the keys of the
 * providers, and another the secrets of the Edge Functions.
 *
 * @param {string} targetDir
 * @param {{ auth: boolean, authMethods?: string[], push?: boolean, mobile?: boolean, appName?: string, appId?: string | null }} options
 */
export function addSupabaseConfig(
  targetDir,
  {
    auth,
    authMethods = [],
    push = false,
    mobile = false,
    appName = "",
    appId = null,
  },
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
  if (providers.length) {
    fs.writeFileSync(
      path.join(dir, ".env.example"),
      providersEnvExample(providers, mobile),
    )
  }
  const secrets = [
    ...(push ? [PUSH_SECRETS] : []),
    ...(authMethods.includes("apple") ? [APPLE_SECRETS] : []),
  ]
  if (secrets.length) {
    const functions = path.join(dir, "functions")
    fs.mkdirSync(functions, { recursive: true })
    fs.writeFileSync(
      path.join(functions, ".env.example"),
      [FUNCTIONS_ENV_INTRO, ...secrets].join("\n"),
    )
  }
}

function providersEnvExample(providers, mobile) {
  const sections = providers.map((provider) => {
    const env = providerEnv(provider)
    const note = providerNote(provider, mobile)
    return `${note}${env}_CLIENT_ID=\n${env}_SECRET=\n`
  })
  return [PROVIDERS_ENV_INTRO, ...sections].join("\n")
}

function providerNote(provider, mobile) {
  if (!ID_TOKEN_PROVIDERS.includes(provider)) return ""
  const ids = mobile ? MOBILE_CLIENT_IDS : WEB_CLIENT_IDS
  return `# ${ids[provider]} The secret can stay empty.\n`
}

function providerEnv(method) {
  return `SUPABASE_AUTH_EXTERNAL_${SUPABASE_PROVIDERS[method].toUpperCase()}`
}
