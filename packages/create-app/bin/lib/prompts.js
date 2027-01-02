import { importBlock } from "./imports.js"
import { importPath, indent, LINE_WIDTH, prop } from "./source.js"

const ARRAY_INDENT = 2
const FIREBASE_CONFIG_KEYS = {
  apiKey: "VITE_FIREBASE_API_KEY",
  projectId: "VITE_FIREBASE_PROJECT_ID",
  messagingSenderId: "VITE_FIREBASE_MESSAGING_SENDER_ID",
  appId: "VITE_FIREBASE_APP_ID",
}

/**
 * The source files of the analytics and push prompts, and of what takes turns
 * with them at the bottom of the screen: the bars of a missing connection and
 * of a new version. They are lit-html in every syntax: src/main renders them
 * next to the app, whatever it is written in.
 *
 * @param {{ analytics: boolean, push: boolean, ui: boolean, i18n: boolean, ext: string, isTypeScript: boolean, projectName: string }} app
 * @returns {Record<string, string>} Sources by file path.
 */
export function promptFiles(app) {
  const files = { [`src/common/prompt.${app.ext}`]: promptSource(app) }
  if (app.hasPrompts) {
    files[`src/api/firebase.${app.ext}`] = firebaseSource(app)
  }
  if (app.analytics) {
    files[`${app.layout.analytics}/index.${app.ext}`] = analyticsSource(app)
  }
  if (app.push) {
    files[`src/api/push.${app.ext}`] = pushSource(app)
    files[`${app.layout.pushPrompt}/index.${app.ext}`] = pushPromptSource(app)
  }
  return files
}

export function envExample(app) {
  const keys = app.hasPrompts ? Object.values(FIREBASE_CONFIG_KEYS) : []
  if (app.analytics) keys.push("VITE_FIREBASE_MEASUREMENT_ID")
  if (app.push) keys.push("VITE_FIREBASE_VAPID_KEY")
  if (app.hasSupabase) keys.push("VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY")
  if (app.auth) keys.push("VITE_TURNSTILE_SITE_KEY")
  if (app.providers.includes("google")) {
    keys.push("VITE_GOOGLE_WEB_CLIENT_ID")
    if (app.mobile) keys.push("VITE_GOOGLE_IOS_CLIENT_ID")
  }
  if (app.providers.includes("apple")) keys.push("VITE_APPLE_SERVICES_ID")
  return keys.map((key) => `${key}=`).join("\n") + "\n"
}

function firebaseSource(app) {
  const entries = Object.entries(FIREBASE_CONFIG_KEYS).map(
    ([key, env]) => `  ${key}: import.meta.env.${env},`,
  )
  if (app.analytics) {
    entries.push(
      "  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,",
    )
  }
  return `export const firebaseConfig = {
${entries.join("\n")}
}
`
}

function promptSource(app) {
  const props = app.isTypeScript
    ? `interface PromptProps {
  message: string
  askLabel: string
  declineLabel: string
  onAsk: () => void
  onDecline: () => void
}

`
    : ""
  const annotation = app.isTypeScript ? ": PromptProps" : ""
  const params = `{ message, askLabel, declineLabel, onAsk, onDecline }${annotation}`
  const signature =
    `  render(${params}) {`.length <= LINE_WIDTH
      ? `  render(${params}) {`
      : `  render({
    message,
    askLabel,
    declineLabel,
    onAsk,
    onDecline,
  }${annotation}) {`

  // With Inglorious UI, analytics asks with a ConsentBanner and push with a
  // PromptBar.
  if (app.ui || !app.hasPrompts) {
    return `${importBlock(promptImports(app, []))}
${renderPromptsSource(app)}`
  }

  return `${importBlock(promptImports(app, []))}

${props}export const Prompt = {
${signature}
    return html\`<div class="app-prompt">
      <p>\${message}</p>
      <button @click=\${onAsk}>\${askLabel}</button>
      <button @click=\${onDecline}>\${declineLabel}</button>
    </div>\`
  },
}
${renderPromptsSource(app)}`
}

function promptImports(app, imports) {
  return [
    ...imports,
    'import { html } from "@inglorious/web"',
    ...(app.hasOffline ? ['import { OfflineBar } from "./offline-bar"'] : []),
    ...(app.hasUpdates ? ['import { UpdateBar } from "./update-bar"'] : []),
    ...(app.isTypeScript ? ['import type { AppApi } from "#types"'] : []),
  ]
}

function renderPromptsSource(app) {
  const annotation = app.isTypeScript ? ": AppApi" : ""
  const prompts = [
    ...(app.analytics ? ['${api.render("analytics")}'] : []),
    ...(app.push ? ['${api.render("pushPrompt")}'] : []),
  ]
  if (app.hasOffline || app.hasUpdates) return promptsInTurn(app, annotation)
  return `
export function renderPrompts(api${annotation}) {
  return html\`${prompts.join(" ")}\`
}
`
}

// The prompts and the bars share the bottom of the screen.
function promptsInTurn(app, annotation) {
  const always = app.isTypeScript ? "!" : ""
  const consent = app.analytics
    ? `  if (api.getEntity("analytics")${always}.isAsking) {
    return html\`\${api.render("analytics")}\`
  }
`
    : ""
  const offline = app.hasOffline
    ? `  const offline = OfflineBar.render(api)
  if (offline) return html\`\${offline}\`
`
    : ""
  const rest = [
    ...(app.hasUpdates ? ["UpdateBar.render(api)"] : []),
    ...(app.push ? ['api.render("pushPrompt")'] : []),
  ].join(" ?? ")
  return `
// One at a time, the most pressing first.
export function renderPrompts(api${annotation}) {
${offline}${consent}  return html\`${rest && `\${${rest}}`}\`
}
`
}

function analyticsSource(app) {
  const imports = [
    'import { firebaseAnalytics } from "@inglorious/firebase/analytics"',
    'import { withStorage } from "@inglorious/store/storage"',
    'import { createAnalytics } from "@inglorious/web/analytics"',
    `import { firebaseConfig } from "${importPath(app.layout.analytics, "src/api/firebase")}"`,
    ...(app.ui
      ? ['import { ConsentBanner } from "@inglorious/ui/consent-banner"']
      : [
          'import { when } from "@inglorious/web/directives/when"',
          `import { Prompt } from "${importPath(app.layout.analytics, "src/common/prompt")}"`,
        ]),
  ]
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.analytics, "src/i18n")}"`,
    )
  if (app.isTypeScript) {
    imports.push('import type { AppAnalyticsEntity, AppApi } from "#types"')
  }
  const label = labelFor(app)
  const params = app.isTypeScript
    ? "entity: AppAnalyticsEntity, api: AppApi"
    : "entity, api"

  const type = `{
  ...createAnalytics({
    adapter: firebaseAnalytics({ firebase: firebaseConfig }),
  }),

  render(${params}) {
${app.ui ? consentBannerRender(label) : promptRender(label)}
  },
}`

  return `${importBlock(imports)}

// The answer outlives the visit: storage keeps a copy of the entity's consent.
export const Analytics = [
${indent(type, ARRAY_INDENT)},
  withStorage(["consent"], { key: "${app.projectName}-analytics" }),
]
`
}

export function supabaseSource(app) {
  if (!app.secureSession) {
    return `import { backendUrl } from "@inglorious/supabase"
import { createClient } from "@supabase/supabase-js"

// On a phone running the app from this computer's dev server, backendUrl
// reaches the local Supabase at this computer's address.
export const supabase = createClient(
  backendUrl(import.meta.env.VITE_SUPABASE_URL),
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)
`
  }
  return `import { NativeBiometric } from "@capgo/capacitor-native-biometric"
import { backendUrl } from "@inglorious/supabase"
import { createSecureStorage } from "@inglorious/web/device/storage"
import { createClient } from "@supabase/supabase-js"

// On a phone running the app from this computer's dev server, backendUrl
// reaches the local Supabase at this computer's address. The session's tokens
// go in the Keychain or Keystore, which the OS doesn't clear with the
// WebView's data; in a browser, localStorage.
export const supabase = createClient(
  backendUrl(import.meta.env.VITE_SUPABASE_URL),
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { storage: createSecureStorage({ plugin: NativeBiometric }) } },
)
`
}

function pushSource(app) {
  const token = app.isTypeScript ? "token: string" : "token"
  const platform = app.isTypeScript ? "platform: string" : "platform"
  return `import { firebasePush } from "@inglorious/firebase/push"

import { firebaseConfig } from "./firebase"
import { supabase } from "./supabase"

export const push = firebasePush({
  firebase: firebaseConfig,
  vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
  saveToken,
  deleteToken,
  tokenKey: "${app.projectName}-push-token",
})

async function saveToken(${token}, ${platform}) {
  const { error } = await supabase.rpc("save_push_token", {
    p_token: token,
    p_platform: platform,
  })
  if (error) throw error
}

async function deleteToken(${token}) {
  const { error } = await supabase
    .from("push_tokens")
    .delete()
    .eq("token", token)
  if (error) throw error
}

// The token goes first: only its signed-in user may delete it.
export async function signOut() {
  await push.unregister().catch(() => {})
  await supabase.auth.signOut()
}
`
}

function pushPromptSource(app) {
  const imports = [
    'import { withStorage } from "@inglorious/store/storage"',
    'import { when } from "@inglorious/web/directives/when"',
    'import { createPushPrompt } from "@inglorious/web/push"',
    `import { push } from "${importPath(app.layout.pushPrompt, "src/api/push")}"`,
    app.ui
      ? 'import { PromptBar } from "@inglorious/ui/prompt-bar"'
      : `import { Prompt } from "${importPath(app.layout.pushPrompt, "src/common/prompt")}"`,
  ]
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.pushPrompt, "src/i18n")}"`,
    )
  if (app.isTypeScript) {
    imports.push('import type { AppApi, AppPushPromptEntity } from "#types"')
  }
  const label = labelFor(app)
  const params = app.isTypeScript
    ? "entity: AppPushPromptEntity, api: AppApi"
    : "entity, api"
  const always = app.isTypeScript ? "!" : ""
  const noConsent = `!api.getEntity("analytics")${always}.isAsking`
  const consentFirst = "    // One question at a time, the consent first.\n"
  let isShown = "entity.isOpen"
  let open = ""
  if (app.hasPreferences) {
    isShown += " && isElsewhere"
    open = `    // The preferences page has a button of its own.
    const isElsewhere = api.getEntity("router")${always}.route !== "preferences"
`
    if (app.analytics) {
      isShown += " && isFirst"
      open += `${consentFirst}    const isFirst = ${noConsent}\n`
    }
  } else if (app.analytics) {
    isShown += ` && ${noConsent}`
    open = consentFirst
  }

  const type = `{
  ...createPushPrompt({ adapter: push }),

  render(${params}) {
${open}    return when(${isShown}, () =>
      ${app.ui ? "PromptBar" : "Prompt"}.render({
        message: ${label("push.prompt", "Turn on push notifications?")},
        askLabel: ${label("push.ask", "Notify me")},
        declineLabel: ${label("push.decline", "Not now")},
        onAsk: () => api.notify(\`#\${entity.id}:pushAsk\`),
        onDecline: () => api.notify(\`#\${entity.id}:pushDecline\`),
      }),
    )
  },
}`

  return `${importBlock(imports)}

// A decline outlives the visit: storage keeps a copy of the entity's answer.
export const PushPrompt = [
${indent(type, ARRAY_INDENT)},
  withStorage(["isDeclined"], { key: "${app.projectName}-push" }),
]
`
}

function labelFor(app) {
  return (key, text) => (app.i18n ? `t("${key}")` : JSON.stringify(text))
}

// Accepting and declining look the same, and closing the banner declines.
function consentBannerRender(label) {
  return `    return ConsentBanner.render({
      isOpen: entity.isAsking,
${prop("title", label("analytics.title", "Your privacy"), "      ")}
${prop("message", label("analytics.prompt", "May we measure how you use this app? It helps us make it better."), "      ")}
${prop("acceptLabel", label("analytics.accept", "Allow"), "      ")}
${prop("rejectLabel", label("analytics.decline", "No thanks"), "      ")}
${prop("closeLabel", label("analytics.close", "Close and decline"), "      ")}
      onAccept: () => api.notify(\`#\${entity.id}:analyticsConsent\`, true),
      onReject: () => api.notify(\`#\${entity.id}:analyticsConsent\`, false),
    })`
}

function promptRender(label) {
  return `    return when(entity.isAsking, () =>
      Prompt.render({
${prop("message", label("analytics.prompt", "May we measure how you use this app? It helps us make it better."), "        ")}
${prop("askLabel", label("analytics.accept", "Allow"), "        ")}
${prop("declineLabel", label("analytics.decline", "No thanks"), "        ")}
        onAsk: () => api.notify(\`#\${entity.id}:analyticsConsent\`, true),
        onDecline: () => api.notify(\`#\${entity.id}:analyticsConsent\`, false),
      }),
    )`
}
