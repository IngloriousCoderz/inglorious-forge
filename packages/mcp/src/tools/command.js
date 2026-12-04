// Builds a fully non-interactive create command. The flags come from the create-app options
// doc and the create-app and create-game skills; nothing is invented.

const APP_TEMPLATES = ["minimal", "js", "ts", "ssx-js", "ssx-ts"]
const GAME_TEMPLATES = ["ijs", "its", "js", "ts", "minimal"]
const APP_ONLY_FLAGS = [
  "ui",
  "theme",
  "mobile",
  "routing",
  "transitions",
  "icons",
  "i18n",
  "languages",
  "analytics",
  "auth",
  "authMethods",
  "push",
  "pwa",
  "ci",
  "appId",
]
const GAME_IGNORED_FLAGS = [
  "syntax",
  "ui",
  "theme",
  "routing",
  "transitions",
  "icons",
  "i18n",
  "languages",
  "analytics",
  "auth",
  "authMethods",
  "push",
  "ci",
]

export function createCommandText(input) {
  const name = input.name.trim()
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) {
    throw new Error("name must be a plain folder name (letters, digits, . _ -)")
  }
  const options = { ...input, name }
  const notes = []
  const flags =
    options.kind === "app"
      ? appFlags(options, notes)
      : gameFlags(options, notes)
  const args = [name, ...flags.map(([flag]) => flag)]
  return [
    "WARNING: omit any flag below and the CLI prompts. Agents cannot answer prompts, so the command hangs (with CI=1 it exits and writes nothing). Run it exactly as written.",
    "",
    "command:",
    `pnpm create @inglorious/${options.kind} ${args.join(" ")}`,
    "",
    "flags:",
    `${name}: project folder`,
    ...flags.map(([flag, why]) => `${flag}: ${why}`),
    ...(notes.length
      ? ["", "notes:", ...notes.map((note) => `- ${note}`)]
      : []),
    "",
    `Prefer npm? Use: npm create @inglorious/${options.kind}@latest -- ${args.join(" ")}`,
    "Flags come from the create-app options doc and the create-app / create-game skills. Call read-skill for details.",
  ].join("\n")
}

function appFlags(options, notes) {
  const template = options.template ?? "ts"
  if (!APP_TEMPLATES.includes(template)) {
    throw new Error(
      `Unknown app template ${template}. Use ${APP_TEMPLATES.join(", ")}`,
    )
  }
  const flags = [
    [`--template=${template}`, "Project template"],
    [
      `--syntax=${options.syntax ?? "lit-html"}`,
      "Rendering syntax (lit-html, jsx or vue)",
    ],
  ]
  if (options.appName) {
    flags.push([
      `--app-name=${quote(options.appName)}`,
      "Name people see (app bar, title, PWA manifest)",
    ])
  }
  if (template === "js" || template === "ts") viteFlags(options, flags, notes)
  else {
    const used = APP_ONLY_FLAGS.filter((key) => options[key] !== undefined)
    const ignored = used.length ? ` (ignored: ${used.join(", ")})` : ""
    notes.push(
      `App feature flags apply to the js and ts templates only. Left out for ${template}${ignored}.`,
    )
  }
  if (template === "minimal") {
    if (options.skills)
      notes.push("--skills left out: it applies to every template but minimal.")
    notes.push(
      "Not confirmed in the docs whether minimal asks about --syntax. If the CLI still prompts, drop it.",
    )
  } else
    flag(
      flags,
      "skills",
      options.skills ?? true,
      "Install Forge agent skills",
      "No agent skills",
    )
  return flags
}

function viteFlags(options, flags, notes) {
  const ui = options.ui ?? true
  const mobile = options.mobile ?? false
  const routing = options.routing ?? true
  const push = options.push ?? false
  const pwa = push ? true : (options.pwa ?? false)
  if (push && options.pwa === false)
    notes.push("push turns PWA on, so --pwa was used instead of --no-pwa.")
  flag(flags, "ui", ui, "Inglorious UI, app bar, toasts", "No Inglorious UI")
  if (ui)
    flags.push([
      `--theme=${options.theme ?? "inglorious"}`,
      "Theme stylesheet (needs UI)",
    ])
  else if (options.theme) notes.push("--theme left out: it needs --ui.")
  flag(flags, "mobile", mobile, "Capacitor, tab bar and safe areas", "Web only")
  if (mobile) {
    flags.push([
      `--app-id=${options.appId ?? defaultAppId(options.name)}`,
      "Reverse-domain id the stores know; fixed after the first release",
    ])
  } else if (options.appId) notes.push("--app-id left out: it needs --mobile.")
  flag(
    flags,
    "ci",
    mobile && (options.ci ?? false),
    "GitHub Actions store release workflow (needs --mobile)",
    "No release workflow",
  )
  if (options.ci && !mobile) notes.push("--ci forced off: it needs --mobile.")
  flag(flags, "routing", routing, "Router, home and about page", "No router")
  const transitions = routing && ui && (options.transitions ?? true)
  flag(
    flags,
    "transitions",
    transitions,
    "View transitions between pages",
    "No page transitions (needs routing and UI)",
  )
  if (ui) {
    const icons = options.icons?.length ? options.icons : ["material"]
    flags.push([`--icons=${icons.join(",")}`, "Iconify icon packs (needs UI)"])
  }
  const i18n = options.i18n ?? Boolean(options.languages?.length)
  flag(flags, "i18n", i18n, "Translations", "No translations")
  if (i18n) {
    const languages = options.languages?.length ? options.languages : ["en"]
    flags.push([
      `--languages=${languages.join(",")}`,
      "Languages; the first is the default",
    ])
  } else if (options.languages?.length)
    notes.push("--languages left out: i18n is off.")
  flag(
    flags,
    "analytics",
    options.analytics ?? false,
    "Firebase analytics with consent prompt",
    "No analytics",
  )
  const auth = options.auth ?? false
  flag(flags, "auth", auth, "Supabase Auth sign-in", "No sign-in")
  if (auth) {
    const methods = options.authMethods?.length
      ? options.authMethods
      : ["password"]
    flags.push([
      `--auth-methods=${methods.join(",")}`,
      "Sign-in methods (password, code)",
    ])
  }
  flag(
    flags,
    "push",
    push,
    "Push through Firebase and Supabase; enables PWA",
    "No push notifications",
  )
  flag(flags, "pwa", pwa, "Installable PWA", "No PWA")
}

function gameFlags(options, notes) {
  const template = options.template ?? "ijs"
  if (!GAME_TEMPLATES.includes(template)) {
    throw new Error(
      `Unknown game template ${template}. Use ${GAME_TEMPLATES.join(", ")}`,
    )
  }
  const flags = [
    [
      `--template=${template}`,
      "Project template (ijs is IngloriousScript, the default and the recommended one)",
    ],
  ]
  const ignored = GAME_IGNORED_FLAGS.filter((key) => options[key] !== undefined)
  notes.push(
    `create-game documents only --template, --app-name, --pwa, --mobile, --app-id and --skills. Left out because unconfirmed for games: ${ignored.length ? ignored.join(", ") : GAME_IGNORED_FLAGS.join(", ")}.`,
  )
  if (template === "minimal") {
    notes.push("The minimal game template takes no flags but --template.")
    return flags
  }
  if (options.appName)
    flags.push([`--app-name=${quote(options.appName)}`, "Name people see"])
  const mobile = options.mobile ?? false
  flag(
    flags,
    "pwa",
    options.pwa ?? false,
    "vite-plugin-pwa, fullscreen manifest, auto-updating service worker",
    "No PWA (otherwise the CLI asks about it)",
  )
  flag(
    flags,
    "mobile",
    mobile,
    "Capacitor, mobile:* scripts, Changesets",
    "No mobile (otherwise the CLI asks about app stores)",
  )
  if (mobile)
    flags.push([
      `--app-id=${options.appId ?? defaultAppId(options.name)}`,
      "Reverse-domain id the stores know",
    ])
  else if (options.appId) notes.push("--app-id left out: it needs --mobile.")
  flag(
    flags,
    "skills",
    options.skills ?? true,
    "Install Forge agent skills",
    "No agent skills",
  )
  return flags
}

function flag(flags, name, value, yes, no) {
  flags.push([value ? `--${name}` : `--no-${name}`, value ? yes : no])
}

function quote(value) {
  return `"${value.replace(/["\\$`]/g, "")}"`
}

function defaultAppId(name) {
  return `com.${name.toLowerCase().replace(/[^a-z0-9_]/g, "") || "my"}.app`
}
