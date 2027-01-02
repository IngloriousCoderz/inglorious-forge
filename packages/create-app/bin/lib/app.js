import fs from "fs"
import { EOL } from "os"
import path from "path"

import * as jsxComponents from "./app-jsx.js"
import * as litComponents from "./app-lit.js"
import * as vueComponents from "./app-vue.js"
import {
  authCatalogue,
  authFiles,
  ID_TOKEN_PROVIDERS,
  REDIRECT_PROVIDERS,
} from "./auth.js"
import {
  CAPACITOR_APP_VERSION,
  CAPACITOR_FIREBASE_VERSION,
  CAPACITOR_VERSION,
  CAPAWESOME_LIVE_UPDATE_VERSION,
  FIREBASE_VERSION,
  INDENTATION,
  LOGOS_VERSION,
  NATIVE_BIOMETRIC_VERSION,
  PASSKEY_VERSION,
  SOCIAL_LOGIN_VERSION,
  SUPABASE_VERSION,
} from "./constants.js"
import {
  ICON_PACKS,
  LANGUAGES,
  NATIVE_UPDATE_TEXTS,
  OFFLINE_TEXTS,
  PROMPT_TEXTS,
  SHELL_TEXTS,
  THEMES,
  UPDATE_TEXTS,
} from "./features.js"
import { importBlock } from "./imports.js"
import { languagePickerFiles } from "./language-picker.js"
import { nativeUpdateFiles } from "./native-update.js"
import { offlineBarFiles } from "./offline-bar.js"
import { profileCatalogue, profileFiles } from "./profile.js"
import { envExample, promptFiles, supabaseSource } from "./prompts.js"
import { shellSource } from "./shell.js"
import {
  appModel,
  call,
  importPath,
  layout,
  LINE_WIDTH,
  union,
} from "./source.js"
import { addSplash } from "./splash.js"
import { updateBarFiles } from "./update-bar.js"

const LAST = -1
const BODY_INDENT = 2
// Where the arguments of `mount` have their bodies, alone or in `ready.then`.
const MOUNT_INDENT = 4
const AFTER_READY_INDENT = 6

const COMPONENTS = {
  "lit-html": litComponents,
  jsx: jsxComponents,
  vue: vueComponents,
}

/**
 * Writes the source of an app with the features chosen: Inglorious UI,
 * routing, page transitions, icon packs, internationalization, a mobile
 * layout, analytics and push prompts, and the page that blocks outdated native
 * builds, in lit-html, JSX or Vue. It replaces the template's hello world,
 * keeping its message type as the example on the home page. The files come
 * out as Prettier and the template's ESLint config would leave them.
 *
 * @param {string} targetDir
 * @param {object} pkg - The package.json being built; dependencies are added.
 * @param {object} options
 * @param {string} options.projectName
 * @param {string} options.appName - The name people see, in the app bar.
 * @param {boolean} options.isTypeScript
 * @param {"lit-html" | "jsx" | "vue"} options.renderer
 * @param {boolean} options.ui
 * @param {string} options.theme - A key of THEMES.
 * @param {boolean} options.mobile
 * @param {boolean} options.routing
 * @param {boolean} options.transitions
 * @param {string[]} options.icons - Keys of ICON_PACKS.
 * @param {string[]} options.languages - Keys of LANGUAGES, the default first.
 * @param {boolean} options.analytics
 * @param {boolean} options.auth
 * @param {string[]} options.authMethods - Keys of AUTH_METHODS.
 * @param {boolean} options.push
 */
export function addAppFeatures(targetDir, pkg, options) {
  const app = { ...options, ext: options.isTypeScript ? "ts" : "js" }
  app.i18n = Boolean(app.languages.length)
  // With routing, the account has pages of its own; without, the app bar has
  // its actions.
  app.hasProfile = app.auth && app.routing
  app.hasPhoto = app.hasProfile && app.ui
  app.hasPreferences = app.hasProfile && (app.i18n || app.analytics || app.push)
  // The table to choose which pushes arrive is Inglorious UI's.
  app.hasPushKinds = app.hasProfile && app.push && app.ui
  // The language is one of the person's preferences: with a page for them, its
  // picker is there rather than in the bar.
  app.isLanguageInBar = app.i18n && !app.hasPreferences
  app.tabs = app.ui && app.routing && app.mobile
  app.links = app.routing && !app.tabs
  app.hasBarNav = app.links || app.isLanguageInBar || (app.auth && !app.routing)
  app.isVue = app.renderer === "vue"
  app.hasPrompts = app.analytics || app.push
  app.nativeUpdate = app.mobile && app.push
  app.hasUpdates = app.pwa || app.nativeUpdate
  // These open without a connection.
  app.hasOffline = app.pwa || app.mobile
  app.hasBars = app.hasPrompts || app.hasUpdates || app.hasOffline
  app.hasSplash = app.auth || app.pwa || app.mobile
  app.hasSupabase = app.push || app.auth
  // The OS can clear a WebView's localStorage: the session goes in the
  // Keychain or Keystore instead.
  app.secureSession = app.mobile && app.auth
  app.gate = app.nativeUpdate || app.auth
  const offered = (methods) =>
    app.auth ? methods.filter((method) => app.authMethods.includes(method)) : []
  app.providers = offered(ID_TOKEN_PROVIDERS)
  app.redirectProviders = offered(REDIRECT_PROVIDERS)
  // In the native app, the plugin opens the system browser for redirects too.
  app.callbackScheme =
    app.mobile && app.redirectProviders.length ? app.appId : null
  app.socialLogin = Boolean(app.providers.length || app.callbackScheme)
  app.hasPasskey = app.auth && app.authMethods.includes("passkey")
  app.hasWaysIn =
    app.hasProfile &&
    Boolean(
      app.providers.length || app.redirectProviders.length || app.hasPasskey,
    )
  app.appLinks = app.mobile && app.routing
  app.backButton = app.mobile && app.routing
  app.layout = layout(app)

  const components = COMPONENTS[app.renderer]
  const componentExt = components.extension(app)
  const model = appModel(app)

  addDependencies(pkg, app)

  const { layout: at } = app
  const files = {
    [`src/main.${app.ext}`]: mainSource(app, model),
    [`${at.app}/index.${componentExt}`]: components.appSource(app, model),
    [`${at.app}/style.css`]: appStyles(app),
    [`${at.home}/index.${componentExt}`]: components.homeSource(app, model),
    [`${at.message}/index.${componentExt}`]: components.messageSource(app),
    [`src/store/index.${app.ext}`]: storeSource(app),
    [`src/store/entities.${app.ext}`]: entitiesSource(app, model),
  }
  if (app.routing) {
    files[`${at.about}/index.${componentExt}`] = components.aboutSource(app)
    files[`${at.notFound}/index.${componentExt}`] =
      components.notFoundSource(app)
    files[`src/store/routes.${app.ext}`] = routesSource(app)
  }
  if (app.i18n) {
    files[`src/i18n/index.${app.ext}`] = i18nSource(app)
    for (const language of app.languages) {
      files[`src/i18n/locales/${language}.json`] =
        JSON.stringify(catalogue(app, language), null, INDENTATION) + EOL
    }
  }
  if (app.tabs) files[`${at.shell}/index.${app.ext}`] = shellSource(app)
  if (app.hasBars) Object.assign(files, promptFiles(app))
  if (app.hasOffline) Object.assign(files, offlineBarFiles(app))
  if (app.auth && app.i18n) Object.assign(files, languagePickerFiles(app))
  if (app.hasUpdates) Object.assign(files, updateBarFiles(app))
  if (app.auth) Object.assign(files, authFiles(app))
  if (app.hasProfile) Object.assign(files, profileFiles(app))
  if (app.hasSupabase) {
    files[`src/api/supabase.${app.ext}`] = supabaseSource(app)
  }
  if (app.hasPrompts || app.auth) files[".env.example"] = envExample(app)
  if (app.nativeUpdate) Object.assign(files, nativeUpdateFiles(app))
  if (app.isTypeScript) {
    files["types/index.d.ts"] = typesSource(app)
  }

  // The template's hello world keeps its messages in the shell; here they move
  // to the home screen that renders them.
  removeTemplateMessages(targetDir, app)

  for (const [file, source] of Object.entries(files)) {
    const filePath = path.join(targetDir, file)
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, source)
  }

  if (app.ui) applyTheme(targetDir, app)
  if (app.hasSplash) addSplash(targetDir)
}

function removeTemplateMessages(targetDir, app) {
  const templateMessages = "src/app/message"
  if (app.layout.message === templateMessages) return
  fs.rmSync(path.join(targetDir, templateMessages), {
    recursive: true,
    force: true,
  })
}

function addDependencies(pkg, app) {
  pkg.dependencies ??= {}
  if (app.ui) pkg.dependencies["@inglorious/ui"] = "workspace:*"
  if (app.i18n) pkg.dependencies["@inglorious/i18n"] = "workspace:*"
  for (const key of app.icons) {
    Object.assign(pkg.dependencies, ICON_PACKS[key].packages)
  }
  if (app.hasPrompts) {
    pkg.dependencies["@inglorious/firebase"] = "workspace:*"
    pkg.dependencies["@capacitor/core"] = CAPACITOR_VERSION
    pkg.dependencies.firebase = FIREBASE_VERSION
  }
  if (app.analytics) {
    pkg.dependencies["@capacitor-firebase/analytics"] =
      CAPACITOR_FIREBASE_VERSION
  }
  if (app.push) {
    pkg.dependencies["@capacitor-firebase/messaging"] =
      CAPACITOR_FIREBASE_VERSION
  }
  if (app.hasSupabase) {
    pkg.dependencies["@supabase/supabase-js"] = SUPABASE_VERSION
    pkg.dependencies["@inglorious/supabase"] = "workspace:*"
  }
  if (app.secureSession) {
    pkg.dependencies["@capgo/capacitor-native-biometric"] =
      NATIVE_BIOMETRIC_VERSION
  }
  if (app.socialLogin) {
    pkg.dependencies["@capacitor/core"] = CAPACITOR_VERSION
    pkg.dependencies["@capgo/capacitor-social-login"] = SOCIAL_LOGIN_VERSION
  }
  if (app.ui && app.providers.length + app.redirectProviders.length) {
    pkg.dependencies["@iconify-icons/logos"] = LOGOS_VERSION
  }
  if (app.hasPasskey && app.mobile) {
    pkg.dependencies["@capgo/capacitor-passkey"] = PASSKEY_VERSION
  }
  if (app.nativeUpdate || app.appLinks || app.backButton) {
    pkg.dependencies["@capacitor/app"] = CAPACITOR_APP_VERSION
  }
  if (app.nativeUpdate) {
    pkg.dependencies["@capawesome/capacitor-live-update"] =
      CAPAWESOME_LIVE_UPDATE_VERSION
  }
}

function catalogue(app, language) {
  const { push } = PROMPT_TEXTS[language]
  const { title, close, ...prompt } = PROMPT_TEXTS[language].analytics
  // Only the ConsentBanner has a title and a close button.
  const analytics = app.ui ? { title, ...prompt, close } : prompt
  return {
    ...LANGUAGES[language].texts,
    ...(app.tabs && { shell: SHELL_TEXTS[language] }),
    ...(app.analytics && { analytics }),
    ...(app.push && { push }),
    ...(app.hasOffline && { offline: OFFLINE_TEXTS[language] }),
    ...(app.hasUpdates && { update: UPDATE_TEXTS[language] }),
    ...(app.nativeUpdate && { nativeUpdate: NATIVE_UPDATE_TEXTS[language] }),
    ...(app.auth && { auth: authCatalogue(language) }),
    ...(app.hasProfile && profileCatalogue(app, language)),
  }
}

function applyTheme(targetDir, app) {
  const htmlPath = path.join(targetDir, "index.html")
  if (!fs.existsSync(htmlPath)) return
  const page = fs.readFileSync(htmlPath, "utf-8")
  fs.writeFileSync(
    htmlPath,
    page.replace("<body>", `<body class="iw-theme-${app.theme}">`),
  )
}

// An import of one of the app's components: Vue's name their file, and
// TypeScript cannot read .vue files, so it is told to expect that.
/** Imports a component from its folder: its index, which a .vue file names. */
function componentImport(app, names, from) {
  if (!app.isVue) return `import { ${names} } from "${from}"`
  const line = `import { ${names} } from "${from}/index.vue"`
  return app.isTypeScript
    ? `// @ts-expect-error - Handled by @inglorious/vite-plugin-vue\n${line}`
    : line
}

function mainSource(app) {
  const hasParts = app.hasBars || app.ui
  const imports = []
  if (app.ui) {
    imports.push(
      'import "@inglorious/ui/base.css"',
      `import "@inglorious/ui/themes/${app.theme}.css"`,
      ...(THEMES[app.theme]?.hasFonts
        ? [`import "@inglorious/ui/themes/${app.theme}-fonts.css"`]
        : []),
      ...uiComponents(app).map((name) => `import "@inglorious/ui/${name}.css"`),
    )
    if (app.transitions) {
      imports.push('import "@inglorious/ui/view-transitions.css"')
    }
  }
  imports.push(`import "${importPath("src", app.layout.app)}/style.css"`)
  imports.push(
    `import { ${hasParts || app.gate ? "html, mount" : "mount"} } from "@inglorious/web"`,
    componentImport(app, "App", importPath("src", app.layout.app)),
    'import { store } from "./store"',
  )
  if (app.i18n) imports.push('import { ready } from "./i18n"')
  if (app.push || app.hasProfile) {
    imports.push('import { supabase } from "./api/supabase"')
  }
  if (app.hasBars) {
    imports.push('import { renderPrompts } from "./common/prompt"')
  }
  if (app.mobile) {
    imports.push(
      'import { Haptics } from "@capacitor/haptics"',
      'import { haptics } from "@inglorious/web/device/haptics"',
    )
  }
  if (app.gate && app.isTypeScript) {
    imports.push('import type { AppApi } from "#types"')
  }

  const args = [
    "store",
    app.gate
      ? "renderApp"
      : hasParts
        ? `(api) => html\`${appParts(app, { indent: app.i18n ? AFTER_READY_INDENT : MOUNT_INDENT })}\``
        : "(api) => App.render(null, api)",
    app.isTypeScript
      ? 'document.getElementById("root")!'
      : 'document.getElementById("root")',
  ]

  const body = app.i18n
    ? `// Mounts once the starting language has loaded, so the first render is
// already translated.
${afterReady(args)}`
    : call("mount", args, "", "")

  const sessionEvents = [
    ...(app.hasProfile
      ? [
          `  if (session) store.notify("#profile:load", session.user)
  else store.notify("#profile:clear")`,
        ]
      : []),
    ...(app.push
      ? [
          '  store.notify(session ? "#pushPrompt:pushStart" : "#pushPrompt:pushStop")',
        ]
      : []),
  ]
  const session = sessionEvents.length
    ? `

supabase.auth.onAuthStateChange((_event, session) => {
${sessionEvents.join("\n")}
})`
    : ""

  const hapticsSetup = app.mobile
    ? `

haptics.use(Haptics)`
    : ""

  return `${importBlock(imports)}

${body}${session}${hapticsSetup}${app.gate ? renderAppSource(app) : ""}
`
}

function renderAppSource(app) {
  const always = app.isTypeScript ? "!" : ""
  const update = app.nativeUpdate
    ? `
  // An outdated native build shows nothing but the update page.
  if (api.getEntity("nativeUpdate")${always}.isUpdateRequired) {
    return html\`\${api.render("nativeUpdate")}\`
  }`
    : ""
  const page = app.auth
    ? `
  // Nothing, which leaves the splash of index.html on screen, until the saved
  // session is read, then the sign-in screen until someone signs in.
  const auth = api.getEntity("auth")${always}
  if (!auth.isReady) return html\`\`
  const page = auth.user ? App.render(null, api) : api.render("auth")`
    : `
  const page = App.render(null, api)`
  return `

function renderApp(api${app.isTypeScript ? ": AppApi" : ""}) {${update}${page}
  return html\`${appParts(app, { main: "${page}" })}\`
}`
}

// What renders beside the app: the consent and permission prompts, which take
// turns with the bars, and the toast stack.
function appParts(
  app,
  { main = "${App.render(null, api)}", indent = BODY_INDENT } = {},
) {
  const parts = [main]
  if (app.hasBars) parts.push("${renderPrompts(api)}")
  const beside = parts.join(" ")
  if (!app.ui) return beside
  const toast = '${api.render("toast")}'
  // Prettier measures a template without what closes it.
  const line = `${" ".repeat(indent)}html\`${beside} ${toast}`
  return line.length <= LINE_WIDTH
    ? `${beside} ${toast}`
    : `${beside}\n${" ".repeat(indent)}${toast}`
}

function afterReady(args) {
  const oneLine = `ready.then(() => ${call("mount", args, "", "")})`
  if (!oneLine.includes("\n") && oneLine.length <= LINE_WIDTH) return oneLine
  return `ready.then(() =>
${call("mount", args, "  ", ",")}
)`
}

function uiComponents(app) {
  const names = ["app-bar", "container", "typography"]
  names.push("flex")
  // The page an unknown address gets has one too.
  if (app.routing) names.push("link")
  if (app.tabs) {
    names.push("bottom-navigation", "drawer", "list", "flex")
    names.push("button", "icon", "icon-button")
  }
  if (app.icons.length) names.push("icon")
  if (app.i18n) names.push("select")
  if (app.analytics) names.push("consent-banner", "button")
  if (app.push) names.push("prompt-bar", "button")
  if (app.hasOffline) names.push("snackbar")
  if (app.hasUpdates) names.push("snackbar", "button")
  if (app.nativeUpdate) names.push("update-required")
  if (app.auth) {
    names.push("input", "button", "alert", "dialog", "confirm-dialog")
    if (["password", "code"].some((way) => app.authMethods.includes(way))) {
      names.push("sign-in-form")
    }
    if (app.authMethods.includes("password")) {
      names.push("icon-button", "password-input")
    }
    const hasProviders = app.providers.length || app.redirectProviders.length
    if (hasProviders || app.hasPasskey) names.push("sign-in-options")
    if (hasProviders) names.push("icon", "switch", "connected-accounts")
    if (app.hasPasskey) names.push("passkey-list")
    if (app.hasPhoto) names.push("avatar", "image-cropper", "crop-dialog")
    if (app.hasPreferences && app.analytics) names.push("switch")
    if (app.hasPushKinds) names.push("notification-preferences")
  }
  names.push("toast")
  return [...new Set(names)]
}

function promptsAboveTabs(app) {
  const offsets = [
    ...(app.analytics ? ["    --iw-consent-banner-offset-bottom: 5rem;"] : []),
    ...(app.push || app.hasUpdates || app.hasOffline
      ? ["    --iw-snackbar-offset-bottom: 5rem;"]
      : []),
  ]
  return `
@media (max-width: 47.99rem) {
  body {
${offsets.join("\n")}
  }
}
`
}

const APP_SHELL = `/* An app shell: the bars stay put and only the page scrolls. The root
   scrolls the screens without bars, such as sign-in. Both scrollers are
   positioned, or what is absolute inside them, such as text for screen readers
   alone, would make the document taller than the screen.
   Not dvh: after a refresh of the installed app, Chrome on Android may count in
   it an address bar that isn't there. */
body {
  height: 100svh;
  display: flex;
  flex-direction: column;
}

#root {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

header,
footer {
  flex: none;
}

main {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-block: 1.5rem;
}
`

const PAGE_LAYOUT = `body {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}

#root {
  flex: 1;
  display: flex;
  flex-direction: column;
}

main {
  flex: 1;
  padding-block: 1.5rem;
}
`

const STILL_BARS = `
/* The bars hold still while the page between them slides. Each name must be
   unique on the page, or the browser skips the transition. */
#root > header {
  view-transition-name: app-bar;
}

#root > footer {
  view-transition-name: tab-bar;
}

#root > .app-drawer {
  view-transition-name: drawer;
}
`

const TABS_OR_DRAWER = `
/* Tabs on phones; on wider screens a drawer, which the menu button opens over
   the page and, from 64rem, hides from beside it. */
@media (max-width: 47.99rem) {
  .iw-drawer.app-drawer,
  .iw-button.app-menu-button {
    display: none;
  }
}

@media (min-width: 48rem) {
  footer {
    display: none;
  }
}

.app-brand-alt {
  display: none;
}

@media (min-width: 64rem) {
  #root {
    transition: padding-inline-start var(--iw-transition-fast);
  }

  #root:has(> .app-drawer) {
    padding-inline-start: 16rem;
  }

  #root:has(> .iw-drawer-collapsed) {
    padding-inline-start: 4rem;
  }

  #root:has(> .iw-drawer-hidden) {
    padding-inline-start: 0;
  }

  #root:has(> .app-drawer:not(.iw-drawer-hidden)) {
    .app-brand {
      display: none;
    }

    .app-brand-alt {
      display: inline;
    }
  }
}

.iw-drawer-collapsed .iw-drawer-title {
  display: none;
}

.iw-app-bar {
  gap: 0.5rem;
}

.iw-app-bar h1 {
  margin: 0;
  font: inherit;
}
`

const AUTH_SCREEN = `
.app-auth {
  width: min(100% - 3rem, 24rem);
  margin: 3rem auto;
}

`

const HIDDEN = `.app-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip-path: inset(50%);
}

`

const AUTH_LANGUAGE = `.app-auth-language {
  margin-block-start: 2rem;
}

`

const PROFILE_PAGES = `.app-person {
  margin-block-end: 1rem;
  text-align: center;
}

.app-person p {
  overflow-wrap: anywhere;
}

.app-back {
  align-self: flex-start;
  color: inherit;
}

.app-back::before {
  content: "← " / "";
}

.app-back:dir(rtl)::before {
  content: "→ " / "";
}
`

const VUE_NAV = `
.iw-app-bar .app-nav {
  margin-inline-start: auto;
}
`

// From here on, only for the apps without Inglorious UI: in the others, Flex
// lays these out.
const PLAIN_BARS = `
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 1.5rem;
  border-block-end: 1px solid #ddd;
}

main {
  padding-inline: 1.5rem;
}

.app-nav {
  display: flex;
  align-items: center;
  gap: 1rem;
}
`

const PLAIN_UPDATE = `
.app-update {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1.5rem;
  text-align: center;
}
`

const PLAIN_ACCOUNT = `
.app-account {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
`

const PLAIN_PROFILE = `
.app-profile {
  width: min(100%, 30rem);
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.app-profile :is(h1, h2, p) {
  margin: 0;
}

.app-person {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.app-stack {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.app-stack > a {
  text-align: center;
}
`

const PLAIN_AUTH = `
.app-auth form,
.app-auth-ways {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.app-auth label,
.app-profile label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.app-auth-error {
  color: #b00020;
}

.app-auth-passkey,
.app-profile .app-check {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.app-auth-ways-in {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
`

const PLAIN_PROMPT = `
.app-prompt {
  position: fixed;
  inset-block-end: 1rem;
  inset-inline: 1rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border: 1px solid #ddd;
  background: #fff;
}

.app-prompt p {
  flex: 1 1 100%;
  margin: 0;
}
`

function appStyles(app) {
  const hasAccount = app.auth && !app.hasProfile
  const sections = [
    app.mobile ? APP_SHELL : PAGE_LAYOUT,
    app.tabs && TABS_OR_DRAWER,
    app.tabs && app.transitions && STILL_BARS,
    app.tabs && app.hasBars && promptsAboveTabs(app),
    app.auth && AUTH_SCREEN,
    app.auth && app.authMethods.includes("password") && HIDDEN,
    app.auth && app.i18n && AUTH_LANGUAGE,
    app.hasProfile && PROFILE_PAGES,
    app.ui && app.isVue && app.hasBarNav && VUE_NAV,
    ...(app.ui
      ? []
      : [
          PLAIN_BARS,
          app.nativeUpdate && PLAIN_UPDATE,
          app.hasBars && PLAIN_PROMPT,
          app.auth && PLAIN_AUTH,
          hasAccount && PLAIN_ACCOUNT,
          app.hasProfile && PLAIN_PROFILE,
        ]),
  ]
  return `${sections
    .filter(Boolean)
    .map((section) => section.trim())
    .join("\n\n")}\n`
}

function storeSource(app) {
  const imports = [
    'import { createStore } from "@inglorious/store"',
    componentImport(app, "Home", importPath("src/store", app.layout.home)),
    componentImport(
      app,
      "Message",
      importPath("src/store", app.layout.message),
    ),
    'import { entities } from "./entities"',
    'import { middlewares } from "./middlewares"',
  ]
  if (app.transitions) {
    imports.push(
      `import { ${app.tabs ? "towardsTab, " : ""}withTransitions } from "@inglorious/ui/view-transitions"`,
    )
  }
  if (app.routing) {
    imports.push(
      'import { Router, setRoutes } from "@inglorious/web/router"',
      componentImport(app, "About", importPath("src/store", app.layout.about)),
      componentImport(
        app,
        "NotFound",
        importPath("src/store", app.layout.notFound),
      ),
      'import { routes } from "./routes"',
    )
  }
  if (app.isTypeScript) {
    imports.push('import type { AppEntity, AppEvents, AppState } from "#types"')
  }
  if (app.i18n) imports.push('import { I18n } from "@/i18n"')
  if (app.ui || app.mobile) {
    imports.push('import { Keyboard } from "@inglorious/web/device/keyboard"')
  }
  if (app.hasOffline) {
    imports.push(
      'import { NetworkStatus } from "@inglorious/web/device/network-status"',
    )
  }
  if (app.mobile) {
    imports.push(
      'import { SystemBars } from "@capacitor/core"',
      'import { createSystemBars } from "@inglorious/web/app/system-bars"',
    )
  }
  if (app.appLinks || app.backButton || app.nativeUpdate) {
    imports.push('import { App as NativeApp } from "@capacitor/app"')
  }
  if (app.appLinks) {
    imports.push(
      'import { createAppLinks } from "@inglorious/web/app/app-links"',
    )
  }
  if (app.backButton) {
    imports.push(
      'import { createBackButton } from "@inglorious/web/app/back-button"',
    )
  }
  if (app.pwa) {
    imports.push('import { createPwaUpdate } from "@inglorious/web/app/pwa"')
  }
  if (app.nativeUpdate) {
    imports.push(
      'import { LiveUpdate } from "@capawesome/capacitor-live-update"',
      'import { liveUpdateManifestUrl } from "@inglorious/supabase"',
      'import { createLiveUpdate } from "@inglorious/web/app/live-update"',
    )
  }
  if (app.analytics) {
    imports.push(
      `import { Analytics } from "${importPath("src/store", app.layout.analytics)}"`,
    )
  }
  if (app.push) {
    imports.push(
      `import { PushPrompt } from "${importPath("src/store", app.layout.pushPrompt)}"`,
    )
  }
  if (app.nativeUpdate) {
    imports.push(
      `import { NativeUpdate } from "${importPath("src/store", app.layout.nativeUpdate)}"`,
    )
  }
  if (app.auth) {
    imports.push(
      `import { Auth } from "${importPath("src/store", app.layout.auth)}"`,
    )
  }
  if (app.hasProfile) {
    imports.push(
      `import { Profile } from "${importPath("src/store", app.layout.profile)}"`,
    )
  }
  if (app.hasPreferences) {
    imports.push(
      `import { Preferences } from "${importPath("src/store", app.layout.preferences)}"`,
    )
  }
  if (app.hasWaysIn) {
    imports.push(
      `import { WaysIn } from "${importPath("src/store", app.layout.waysIn)}"`,
    )
  }
  if (app.hasPhoto) {
    imports.push('import { ImageCropper } from "@inglorious/ui/image-cropper"')
  }
  if (app.tabs) {
    imports.push(
      `import { Shell } from "${importPath("src/store", app.layout.shell)}"`,
    )
  }
  if (app.ui) imports.push('import { Toast } from "@inglorious/ui/toast"')

  const types = ["Message", "Home"]
  if (app.routing) types.push("About", "NotFound", "Router")
  if (app.tabs) types.push("Shell")
  if (app.i18n) types.push("I18n")
  if (app.analytics) types.push("Analytics")
  if (app.push) types.push("PushPrompt")
  if (app.nativeUpdate) types.push("NativeUpdate")
  if (app.auth) types.push("Auth")
  if (app.hasProfile) types.push("Profile")
  if (app.hasPreferences) types.push("Preferences")
  if (app.hasWaysIn) types.push("WaysIn")
  if (app.hasPhoto) types.push("ImageCropper")
  if (app.ui) types.push("Toast")
  if (app.ui || app.mobile) types.push("Keyboard")
  if (app.hasOffline) types.push("NetworkStatus")
  if (app.mobile)
    types.push("SystemBars: createSystemBars({ plugin: SystemBars })")
  if (app.appLinks)
    types.push("AppLinks: createAppLinks({ plugin: NativeApp })")
  if (app.backButton) {
    types.push("BackButton: createBackButton({ plugin: NativeApp })")
  }
  if (app.pwa) types.push("PwaUpdate: createPwaUpdate()")
  if (app.nativeUpdate) types.push("LiveUpdate: LiveUpdateType")
  const oneLine = `  types: { ${types.join(", ")} },`
  const typesValue =
    oneLine.length <= LINE_WIDTH
      ? oneLine
      : `  types: {
${types.map((type) => `    ${type},`).join("\n")}
  },`
  const generics = app.isTypeScript ? "<AppEntity, AppState, AppEvents>" : ""
  const liveUpdate = app.nativeUpdate
    ? `
// Only release builds are stamped: a development build must not update itself.
const LiveUpdateType = createLiveUpdate({
  plugin: LiveUpdate,
  app: NativeApp,
  manifestUrl: liveUpdateManifestUrl(import.meta.env.VITE_SUPABASE_URL),
  release: Number(import.meta.env.VITE_LIVE_UPDATE_RELEASE),
})
`
    : ""

  return `${importBlock(imports)}
${app.transitions && app.tabs ? tabSlideSource(app) : ""}${app.routing ? "\nsetRoutes(routes)\n" : ""}${liveUpdate}
export const store = createStore${generics}({
${typesValue}
  entities,
  ${middlewaresSource(app)}
${singletonsComment(app)}
  autoCreateEntities: true,
  // Freezes the state in development, so a write outside a handler throws.
  devMode: import.meta.env.DEV,
})
`
}

function tabSlideSource(app) {
  const routes = ["home", "about", ...(app.hasProfile ? ["profile"] : [])]
  return `
// Where the tab bar shows, as in src/app/style.css.
const TABS_QUERY = "(max-width: 47.99rem)"

// The pages of the tab bar, in its order.
const slideToTab = towardsTab([${routes.map((route) => `"${route}"`).join(", ")}])
`
}

function middlewaresSource(app) {
  if (!app.transitions) return "middlewares,"
  if (!app.tabs) return "middlewares: [withTransitions(), ...middlewares],"
  return `middlewares: [
    withTransitions({
      direction: (navigation) =>
        matchMedia(TABS_QUERY).matches
          ? slideToTab(navigation)
          : navigation.type,
    }),
    ...middlewares,
  ],`
}

function singletonsComment(app) {
  const words =
    `Creates an entity for each type that has none: ${singletons(app).join(", ")}.`.split(
      " ",
    )
  const lines = ["  //"]
  for (const word of words) {
    const line = `${lines.at(LAST)} ${word}`
    if (line.length <= LINE_WIDTH) lines[lines.length + LAST] = line
    else lines.push(`  // ${word}`)
  }
  return lines.join("\n")
}

function singletons(app) {
  const ids = ["home"]
  if (app.routing) ids.push("about", "notFound", "router")
  if (app.tabs) ids.push("shell")
  if (app.i18n) ids.push("i18n")
  if (app.analytics) ids.push("analytics")
  if (app.push) ids.push("pushPrompt")
  if (app.nativeUpdate) ids.push("nativeUpdate", "liveUpdate")
  if (app.auth) ids.push("auth")
  if (app.hasProfile) ids.push("profile")
  if (app.hasPreferences) ids.push("preferences")
  if (app.hasWaysIn) ids.push("waysIn")
  if (app.ui) ids.push("toast")
  if (app.ui || app.mobile) ids.push("keyboard")
  if (app.hasOffline) ids.push("networkStatus")
  if (app.mobile) ids.push("systemBars")
  if (app.appLinks) ids.push("appLinks")
  if (app.pwa) ids.push("pwaUpdate")
  return ids
}

function entitiesSource(app, { pages }) {
  const head = app.isTypeScript
    ? `import type { AppState } from "#types"

export const entities: Partial<AppState> = {`
    : "export const entities = {"
  const rootPaths = pages.map((page) => `"${page.path}"`).join(", ")
  const backButton = app.backButton
    ? `
  // Back from a top-level page closes the app, as on other Android apps.
  backButton: { type: "BackButton", rootPaths: [${rootPaths}] },`
    : ""
  const photoCropper = app.hasPhoto
    ? `
  // The square the profile photo is cut to, in its dialog.
  photoCropper: { type: "ImageCropper", aspectRatio: 1 },`
    : ""
  return `${head}
  message1: { type: "Message", who: "world" },
  message2: { type: "Message", who: "wide" },
  message3: { type: "Message", who: "web" },${photoCropper}${backButton}
}
`
}

function routesSource(app) {
  const head = app.isTypeScript
    ? `import type { RoutesConfig } from "@inglorious/web/router"

// Each path names the entity its page renders.
export const routes: RoutesConfig = {`
    : `// Each path names the entity its page renders.
export const routes = {`
  return `${head}
  "/": "home",
  "/about": "about",${accountRoutes(app)}
  "*": "notFound",
}
`
}

function accountRoutes(app) {
  const routes = [
    ...(app.hasProfile ? [["/profile", "profile"]] : []),
    ...(app.hasPreferences ? [["/preferences", "preferences"]] : []),
    ...(app.hasWaysIn ? [["/ways-in", "waysIn"]] : []),
  ]
  return routes.map(([url, id]) => `\n  "${url}": "${id}",`).join("")
}

function i18nSource(app) {
  const [defaultLocale] = app.languages
  return `import { createI18n } from "@inglorious/i18n"

// One catalogue per language in ./locales, loaded when it is needed. Adding a
// language is adding its file.
export const { I18n, t, ready } = createI18n({
  catalogues: import.meta.glob("./locales/*.json"),
  defaultLocale: "${defaultLocale}",
  storageKey: "${app.projectName}-locale",
})
`
}

/**
 * `export type AppEvents = EventsOf<...>`, wrapped as Prettier would: on one
 * line if it fits, then with the types on a line of their own, then one per
 * line.
 */
function eventsOf(types) {
  const head = "export type AppEvents = EventsOf<"
  const oneLine = `${head}${types.join(" | ")}>`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  const inner = `  ${types.join(" | ")}`
  if (inner.length <= LINE_WIDTH) return `${head}\n${inner}\n>`
  return `${head}\n${types.map((type) => `  | ${type}`).join("\n")}\n>`
}

function typesSource(app) {
  const imports = [
    'import "./vite-env"',
    `import type {
  BaseEntity,
  EntitiesState,
  EntityType,
  EventsOf,
} from "@inglorious/store"`,
    'import type { Api, TemplateResult } from "@inglorious/web"',
  ]
  const entities = ["MessageEntity", "HomeEntity"]
  // The types whose events the app sends: its own, then the libraries'.
  const eventTypes = ["MessageType"]
  if (app.renderer === "lit-html") eventTypes.push("HomeType")
  const declarations = [
    `export interface MessageEntity extends BaseEntity {
  type: "Message"
  who: string
  isUpperCase?: boolean
}`,
    `export interface HomeEntity extends BaseEntity {
  type: "Home"
}`,
  ]
  const state = [
    "  home: HomeEntity",
    "  message1: MessageEntity",
    "  message2: MessageEntity",
    "  message3: MessageEntity",
  ]

  if (app.routing) {
    imports.push(
      'import type { RouterEntity, RouterType } from "@inglorious/web/router"',
    )
    eventTypes.push("RouterType")
    entities.push("AboutEntity", "NotFoundEntity", "AppRouterEntity")
    declarations.push(
      `export interface AboutEntity extends BaseEntity {
  type: "About"
}`,
      `export interface NotFoundEntity extends BaseEntity {
  type: "NotFound"
}`,
      `export interface AppRouterEntity extends RouterEntity {
  type: "Router"
}`,
    )
    state.unshift("  router: AppRouterEntity")
    state.push("  about: AboutEntity", "  notFound: NotFoundEntity")
  }
  if (app.tabs) {
    eventTypes.push("ShellType")
    entities.push("ShellEntity")
    declarations.push(
      `export interface ShellEntity extends BaseEntity {
  type: "Shell"
  isDrawerOpen: boolean
  isDrawerHidden: boolean
  isDrawerCollapsed: boolean
}`,
    )
    state.push("  shell: ShellEntity")
  }
  if (app.i18n) {
    imports.push('import type { I18nEntity, I18nType } from "@inglorious/i18n"')
    eventTypes.push("I18nType")
    entities.push("AppI18nEntity")
    declarations.push(
      `export interface AppI18nEntity extends I18nEntity {
  type: "I18n"
}`,
    )
    state.unshift("  i18n: AppI18nEntity")
  }
  if (app.analytics) {
    imports.push(
      'import type { AnalyticsEntity, AnalyticsType } from "@inglorious/web/analytics"',
    )
    eventTypes.push("AnalyticsType")
    entities.push("AppAnalyticsEntity")
    declarations.push(
      `export interface AppAnalyticsEntity extends AnalyticsEntity {
  type: "Analytics"
}`,
    )
    state.push("  analytics: AppAnalyticsEntity")
  }
  if (app.push) {
    imports.push(
      'import type { PushPromptEntity, PushPromptType } from "@inglorious/web/push"',
    )
    eventTypes.push("PushPromptType")
    entities.push("AppPushPromptEntity")
    declarations.push(
      `export interface AppPushPromptEntity extends PushPromptEntity {
  type: "PushPrompt"
}`,
    )
    state.push("  pushPrompt: AppPushPromptEntity")
  }
  if (app.nativeUpdate) {
    imports.push(
      `import type {
  NativeUpdateEntity,
  NativeUpdateType,
} from "@inglorious/web/app/update"`,
    )
    eventTypes.push("NativeUpdateType")
    entities.push("AppNativeUpdateEntity")
    declarations.push(
      `export interface AppNativeUpdateEntity extends NativeUpdateEntity {
  type: "NativeUpdate"
}`,
    )
    state.push("  nativeUpdate: AppNativeUpdateEntity")
  }
  if (app.auth) {
    imports.push(
      'import type { AuthEntity, AuthType } from "@inglorious/web/auth"',
    )
    eventTypes.push("AuthType")
    entities.push("AppAuthEntity")
    declarations.push(
      `export interface AppAuthEntity extends AuthEntity {
  type: "Auth"
}`,
    )
    state.push("  auth: AppAuthEntity")
  }
  if (app.hasProfile) {
    imports.push(
      'import type { User } from "@supabase/supabase-js"',
      'import type { AsyncEvents, RequestStatus } from "@inglorious/store/async"',
      `import type { AuthError } from "@inglorious/web/auth"`,
    )
    eventTypes.push("ProfileType")
    entities.push("ProfileEntity")
    declarations.push(
      `export interface ProfileData {
  name: string${app.hasPhoto ? "\n  avatarPath: string | null" : ""}${app.hasPushKinds ? "\n  mutedPush: string[]" : ""}
}`,
      `export interface ProfileEntity${app.hasPhoto ? '\n  extends BaseEntity, ProfileData, CropFields<"photo", AuthError>' : " extends BaseEntity, ProfileData"} {
  type: "Profile"
  isEditing: boolean
  loadStatus?: RequestStatus
  loadError?: AuthError | null
  saveStatus?: RequestStatus
  saveError?: AuthError | null${app.hasPushKinds ? "\n  mutedStatus?: RequestStatus\n  mutedError?: AuthError | null" : ""}
}`,
    )
    state.push("  profile: ProfileEntity")
  }
  if (app.hasPreferences) {
    if (app.push) eventTypes.push("PreferencesType")
    entities.push("PreferencesEntity")
    declarations.push(
      `export interface PreferencesEntity extends BaseEntity {
  type: "Preferences"
}`,
    )
    state.push("  preferences: PreferencesEntity")
  }
  if (app.hasWaysIn) {
    entities.push("WaysInEntity")
    declarations.push(
      `export interface WaysInEntity extends BaseEntity {
  type: "WaysIn"
}`,
    )
    state.push("  waysIn: WaysInEntity")
  }
  if (app.hasPhoto) {
    imports.push(
      'import type { CropEvents, CropFields } from "@inglorious/ui/crop-dialog"',
      `import type {
  ImageCropperProps,
  ImageCropperType,
} from "@inglorious/ui/image-cropper"`,
    )
    eventTypes.push("ImageCropperType")
    entities.push("PhotoCropperEntity")
    declarations.push(
      `export interface PhotoCropperEntity extends ImageCropperProps {
  type: "ImageCropper"
}`,
    )
    state.push("  photoCropper: PhotoCropperEntity")
  }

  if (app.ui) {
    imports.push(
      'import type { ToastEntity, ToastType } from "@inglorious/ui/toast"',
    )
    eventTypes.push("ToastType")
    entities.push("AppToastEntity")
    declarations.push(
      `export interface AppToastEntity extends ToastEntity {
  type: "Toast"
}`,
    )
    state.push("  toast: AppToastEntity")
  }
  const libraryTypes = [
    app.ui || app.mobile
      ? ["Keyboard", "@inglorious/web/device/keyboard", "keyboard"]
      : null,
    app.hasOffline
      ? [
          "NetworkStatus",
          "@inglorious/web/device/network-status",
          "networkStatus",
        ]
      : null,
    app.mobile
      ? ["SystemBars", "@inglorious/web/app/system-bars", "systemBars"]
      : null,
    app.appLinks
      ? ["AppLinks", "@inglorious/web/app/app-links", "appLinks"]
      : null,
    app.backButton
      ? ["BackButton", "@inglorious/web/app/back-button", "backButton"]
      : null,
    app.pwa ? ["PwaUpdate", "@inglorious/web/app/pwa", "pwaUpdate"] : null,
    app.nativeUpdate
      ? ["LiveUpdate", "@inglorious/web/app/live-update", "liveUpdate"]
      : null,
  ].filter(Boolean)
  for (const [name, from, id] of libraryTypes) {
    const oneLine = `import type { ${name}Entity, ${name}Type } from "${from}"`
    imports.push(
      oneLine.length <= LINE_WIDTH
        ? oneLine
        : `import type {
  ${name}Entity,
  ${name}Type,
} from "${from}"`,
    )
    eventTypes.push(`${name}Type`)
    entities.push(`App${name}Entity`)
    declarations.push(
      `export interface App${name}Entity extends ${name}Entity {
  type: "${name}"
}`,
    )
    state.push(`  ${id}: App${name}Entity`)
  }

  return `${importBlock(imports)}

${declarations.join("\n\n")}

// Union type of all entities
${union("AppEntity", entities)}

// State type with known entity IDs
export interface AppState extends EntitiesState<AppEntity> {
${state.join("\n")}
}

// The events the app's types answer, so that \`notify\` checks them.
${eventsOf(eventTypes)}

export type AppApi = Api<AppEntity, AppState, AppEvents>

// Each type's events and their payloads. Declare types with \`type\`, not
// \`interface\`: an interface does not fit the store's \`types\`.
export type MessageType = {
  click: (entity: MessageEntity) => void
  render: (entity: MessageEntity, api: AppApi) => TemplateResult
}
${
  app.tabs
    ? `
export type ShellType = {
  create: (entity: ShellEntity) => void
  drawerToggle: (entity: ShellEntity, payload: { isDocked: boolean }) => void
  drawerClose: (entity: ShellEntity) => void
  drawerCollapseToggle: (entity: ShellEntity) => void
}
`
    : ""
}${
    app.renderer === "lit-html"
      ? `
export type HomeType = {
  render: (entity: HomeEntity, api: AppApi) => TemplateResult
}
`
      : ""
  }
${app.hasProfile ? profileTypeSource(app) : ""}// A shorthand for a type: \`{ ... } satisfies AppType<MessageEntity>\` infers
// its handlers' parameters, but neither lists its events nor types payloads.
export type AppType<TEntity extends AppEntity> = EntityType<TEntity, AppApi>
`
}

function profileTypeSource(app) {
  const photo = app.hasPhoto
    ? ` &
  CropEvents<"photo", ProfileEntity, string | null, AppApi> &
  AsyncEvents<"photoRemove", ProfileEntity, null, string | null, AppApi>`
    : ""
  const mutedChange = app.hasPushKinds
    ? `  mutedChange: (
    entity: ProfileEntity,
    change: { kind: string; isOn: boolean },
    api: AppApi,
  ) => void
`
    : ""
  const mutedSave = app.hasPushKinds
    ? ` &
  AsyncEvents<"mutedSave", ProfileEntity, string[], void, AppApi>`
    : ""
  const preferences = app.push
    ? `export type PreferencesType = {
  routeChange: (
    entity: PreferencesEntity,
    payload: { route: string },
    api: AppApi,
  ) => void
  render: (entity: PreferencesEntity, api: AppApi) => TemplateResult
}

`
    : ""
  return `export type ProfileType = {
  create: (entity: ProfileEntity) => void
  clear: (entity: ProfileEntity, payload: void, api: AppApi) => void
  routeChange: (entity: ProfileEntity) => void
  editStart: (entity: ProfileEntity) => void
  editCancel: (entity: ProfileEntity) => void
${mutedChange}  render: (entity: ProfileEntity, api: AppApi) => TemplateResult
} & AsyncEvents<"load", ProfileEntity, User, ProfileData, AppApi> &
  AsyncEvents<"save", ProfileEntity, string, string, AppApi>${photo}${mutedSave}

${preferences}`
}
