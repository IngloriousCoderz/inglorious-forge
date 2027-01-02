import fs from "fs"
import os from "os"
import path from "path"
import { check } from "prettier"
import { afterEach, describe, expect, it } from "vitest"

import { addAppFeatures } from "./app.js"
import { addAuthSupport } from "./auth.js"
import { AUTH_TEXTS } from "./auth-texts.js"
import { LANGUAGES, OFFLINE_TEXTS, UPDATE_TEXTS } from "./features.js"
import { addFirebaseSupport } from "./firebase.js"
import { PROFILE_TEXTS } from "./profile-texts.js"

const TEMPLATES = path.join(import.meta.dirname, "../../templates")
const LAST = -1
const STYLE = { semi: false }
const ALL_WAYS = [
  "password",
  "code",
  "google",
  "apple",
  "microsoft",
  "facebook",
  "linkedin",
  "github",
  "discord",
  "passkey",
]
const NOTHING = {
  projectName: "my-app",
  appName: "My App",
  appId: "com.example.app",
  isTypeScript: false,
  renderer: "lit-html",
  ui: false,
  theme: "inglorious",
  mobile: false,
  routing: false,
  transitions: false,
  icons: [],
  languages: [],
  analytics: false,
  auth: true,
  authMethods: ["password"],
  push: false,
  pwa: false,
}
const EVERYTHING = {
  ...NOTHING,
  ui: true,
  mobile: true,
  routing: true,
  icons: ["material"],
  languages: ["en", "it"],
  analytics: true,
  authMethods: ALL_WAYS,
  push: true,
  pwa: true,
}
const ROUTED = { ...NOTHING, routing: true }

const targets = []

afterEach(() => {
  for (const dir of targets.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

function scaffold(options, { template } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "create-app-"))
  targets.push(dir)
  if (template) {
    fs.cpSync(path.join(TEMPLATES, template), dir, { recursive: true })
  }
  addAppFeatures(dir, {}, options)
  return Object.fromEntries(
    fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .map((file) => [
        path.relative(dir, file),
        fs.readFileSync(file, "utf-8"),
      ]),
  )
}

function keysOf(value, prefix = "") {
  if (typeof value !== "object") return [prefix]
  return Object.entries(value).flatMap(([key, inner]) =>
    keysOf(inner, `${prefix}.${key}`),
  )
}

describe("the account's pages", () => {
  it("come with sign-in and routing", () => {
    const files = scaffold(EVERYTHING)
    for (const page of ["profile", "preferences", "ways-in"]) {
      expect(files).toHaveProperty([`src/views/${page}/index.js`])
      expect(files["src/store/routes.js"]).toContain(`"/${page}"`)
    }
    expect(files["src/main.js"]).toContain("#profile:load")

    const bare = scaffold({ ...EVERYTHING, routing: false })
    expect(Object.keys(bare).join()).not.toMatch(/profile|ways-in/)
  })

  it("leave out the ones an app has nothing for", () => {
    const files = scaffold(ROUTED)
    expect(files).toHaveProperty(["src/views/profile/index.js"])
    expect(files).not.toHaveProperty(["src/views/preferences/index.js"])
    expect(files).not.toHaveProperty(["src/views/ways-in/index.js"])
    expect(files["src/views/profile/index.js"]).not.toMatch(
      /preferences|ways-in|photo/i,
    )
  })

  it("keep each text in every language", () => {
    for (const language of Object.keys(AUTH_TEXTS)) {
      expect(keysOf(PROFILE_TEXTS[language])).toEqual(keysOf(PROFILE_TEXTS.en))
    }
  })
})

describe("the choice of pushes", () => {
  const kinds = "src/common/notification-kinds.js"
  const preferences = "src/views/preferences/index.js"

  it("lists its kinds in one file, and saves the ones turned off", () => {
    const files = scaffold(EVERYTHING)
    expect(files[kinds]).toContain('NOTIFICATION_KINDS = ["message"]')
    expect(files[preferences]).toContain("NotificationPreferences.render")
    expect(files["src/api/profile.js"]).toContain("muted_push: kinds")
    expect(files["src/views/profile/index.js"]).toContain("mutedChange(")
    expect(files["src/main.js"]).toContain("notification-preferences.css")

    const untranslated = scaffold({ ...EVERYTHING, languages: [] })
    expect(untranslated[kinds]).toContain('label: "New messages"')
  })

  it("is there only with push and Inglorious UI", () => {
    for (const option of ["push", "ui"]) {
      const files = scaffold({ ...EVERYTHING, [option]: false })
      expect(files).not.toHaveProperty([kinds])
      expect(Object.values(files).join("\n")).not.toMatch(
        /muted_?push|NotificationPreferences/i,
      )
    }
  })

  it.each([
    [true, true],
    [true, false],
    [false, true],
  ])(
    "reaches the database after the push trigger: ui %s, push %s",
    (ui, push) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "create-app-"))
      targets.push(dir)
      const options = { ...EVERYTHING, ui, push, templatesRoot: TEMPLATES }
      addFirebaseSupport(dir, {}, options)
      addAuthSupport(dir, {}, TEMPLATES, options)

      const names = fs
        .readdirSync(path.join(dir, "supabase/migrations"))
        .sort()
        .map((file) => file.replace(/^\d+_/, ""))
      expect(names.includes("push_kinds.sql")).toBe(ui && push)
      if (ui && push) expect(names.at(LAST)).toBe("push_kinds.sql")
    },
  )
})

describe("page transitions", () => {
  it("slide towards the tapped tab, in the order of the tab bar", () => {
    const withTabs = { ...EVERYTHING, transitions: true }
    const store = (app) => scaffold(app)["src/store/index.js"]

    expect(store(withTabs)).toContain(
      'towardsTab(["home", "about", "profile"])',
    )
    expect(store({ ...withTabs, auth: false })).toContain(
      'towardsTab(["home", "about"])',
    )
    expect(store({ ...withTabs, mobile: false })).toContain("withTransitions()")
  })
})

describe("the offer of a new version", () => {
  const main = "src/main.js"
  const prompt = "src/common/prompt.js"
  const bar = "src/common/update-bar.js"

  it("comes with a PWA, alone beside the app", () => {
    const files = scaffold({ ...NOTHING, auth: false, pwa: true })

    expect(files[main]).toContain("${renderPrompts(api)}")
    expect(files[prompt]).toContain("UpdateBar.render(api)")
    expect(files).not.toHaveProperty(["src/api/firebase.js"])
    expect(files[bar]).toContain("#pwaUpdate:pwaUpdateApply")
    expect(files[bar]).not.toContain("liveUpdate")
    expect(files["src/app/style.css"]).toContain(".app-prompt")
  })

  it("covers the live updates of the native apps", () => {
    const files = scaffold(EVERYTHING)

    expect(files[bar]).toContain("#pwaUpdate:pwaUpdateApply")
    expect(files[bar]).toContain("#liveUpdate:liveUpdateApply")
    expect(files[main]).toContain("@inglorious/ui/snackbar.css")
  })

  it("waits for the consent and comes before the push prompt", () => {
    const source = scaffold(EVERYTHING)[prompt]

    expect(source).toContain('api.getEntity("analytics").isAsking')
    expect(source).toContain(
      'UpdateBar.render(api) ?? api.render("pushPrompt")',
    )
  })

  it("is not there without updates", () => {
    const files = scaffold({ ...NOTHING, analytics: true })

    expect(files).not.toHaveProperty([bar])
    expect(files[prompt]).not.toContain("UpdateBar")
  })

  it("speaks every language", () => {
    expect(Object.keys(UPDATE_TEXTS)).toEqual(Object.keys(LANGUAGES))
  })
})

describe("the sign-in screen", () => {
  const auth = "src/app/auth/index.js"
  const picker = "src/common/language-picker.js"

  it("tells password managers whose password it is", () => {
    for (const ui of [false, true]) {
      const source = scaffold({ ...NOTHING, ui })[auth]
      // The password, sign-up and reset steps.
      expect(source.match(/usernameHint\(entity\)[},]/g)).toHaveLength(3)
      expect(source).toContain('autocomplete="username"')
    }
    expect(scaffold({ ...NOTHING, authMethods: ["code"] })[auth]).not.toContain(
      "usernameHint",
    )
  })

  it("lets who can't read it change its language", () => {
    for (const routing of [false, true]) {
      const files = scaffold({ ...NOTHING, routing, languages: ["en", "it"] })
      expect(files[auth]).toContain("LanguagePicker.render(api)")
      expect(files[picker]).toContain("#i18n:localeChange")
    }
    expect(scaffold(NOTHING)).not.toHaveProperty([picker])
  })

  it("says it is busy while a request is under way", () => {
    for (const ui of [false, true]) {
      const files = scaffold({ ...ROUTED, ui })
      expect(files[auth]).toContain("Please wait…")
      expect(files["src/views/profile/index.js"]).toContain("Please wait…")
      expect(files["src/views/profile/index.js"]).toContain("Saving…")
    }
  })
})

describe("an address no page has", () => {
  it.each(["lit-html", "jsx", "vue"])(
    "gets a page of its own: %s",
    (renderer) => {
      const files = scaffold({ ...ROUTED, renderer })
      const page = Object.keys(files).find((file) => /not-found/.test(file))

      expect(files["src/store/routes.js"]).toContain('"*": "notFound"')
      expect(files["src/store/index.js"]).toContain("NotFound")
      expect(files[page]).toContain("Page not found")
      expect(files[page]).toContain('<a href="/">')
    },
  )
})

describe("the offline bar", () => {
  const bar = "src/common/offline-bar.js"

  it("comes with the apps that open without a connection", () => {
    for (const option of ["pwa", "mobile"]) {
      const files = scaffold({ ...NOTHING, [option]: true })
      expect(files[bar]).toContain("isOnline")
      expect(files["src/store/index.js"]).toContain("NetworkStatus")
      expect(files["src/common/prompt.js"]).toContain("OfflineBar.render(api)")
    }
    expect(scaffold(NOTHING)).not.toHaveProperty([bar])
  })

  it("speaks every language", () => {
    expect(Object.keys(OFFLINE_TEXTS)).toEqual(Object.keys(LANGUAGES))
  })
})

describe("the splash", () => {
  const isShown = (files) => files["index.html"].includes("app-splash")
  const template = "js"

  it("covers the start of the apps that have one", () => {
    const files = scaffold(NOTHING, { template })
    expect(isShown(files)).toBe(true)
    expect(files["public/style.css"]).toContain("#root:empty + .app-splash")
    expect(isShown(scaffold({ ...ROUTED, auth: false }, { template }))).toBe(
      false,
    )
  })

  it("comes out formatted", async () => {
    const files = scaffold(EVERYTHING, { template })
    for (const file of ["index.html", "public/style.css"]) {
      expect(await check(files[file], { ...STYLE, filepath: file })).toBe(true)
    }
  })
})

describe("the layout", () => {
  const style = "src/app/style.css"
  const flex = "@inglorious/ui/flex"

  it.each(["lit-html", "jsx", "vue"])(
    "is Flex's with Inglorious UI: %s",
    (renderer) => {
      for (const app of [NOTHING, ROUTED, EVERYTHING]) {
        const files = scaffold({ ...app, renderer, ui: true })
        const sources = Object.values(files).join("\n")
        expect(files["src/main.js"]).toContain(`${flex}.css`)
        expect(sources).toContain(`{ Flex } from "${flex}"`)
        expect(sources).not.toMatch(
          /app-(stack|actions|account|auth-ways|update)\b/,
        )
        expect(files[style]).not.toMatch(/\.app-[^{}]*\{[^}]*display: flex/)
      }
    },
  )

  it.each(["lit-html", "jsx", "vue"])(
    "leaves no text or link by hand in the pages: %s",
    (renderer) => {
      const files = scaffold({ ...EVERYTHING, renderer })
      for (const [file, source] of Object.entries(files)) {
        if (!file.startsWith("src/views/") || file.includes("message")) continue
        expect(source).not.toMatch(/<(h1|h2|p|a|section)\b/)
        if (/import \{ html\b/.test(source)) expect(source).toContain("html`")
      }
      expect(files["src/main.js"]).toContain("@inglorious/ui/typography.css")
      expect(files["src/main.js"]).toContain("@inglorious/ui/link.css")
    },
  )

  it("is the app's own CSS without it", () => {
    const files = scaffold(ROUTED)
    expect(Object.values(files).join("\n")).not.toContain(flex)
    expect(files[style]).toMatch(/\.app-stack \{\s+display: flex/)
    expect(files[style]).toMatch(/\.app-nav \{\s+display: flex/)
  })
})

describe("the source of an app with sign-in", () => {
  const flags = [false, true]
  const some = { authMethods: ["code", "google", "passkey"] }
  const apps = flags.flatMap((isTypeScript) =>
    flags.flatMap((ui) => [
      { ...NOTHING, isTypeScript, ui },
      { ...EVERYTHING, routing: false, isTypeScript, ui },
      { ...ROUTED, isTypeScript, ui },
      { ...ROUTED, ...some, languages: ["it"], isTypeScript, ui },
      { ...ROUTED, ...some, analytics: true, isTypeScript, ui },
      {
        ...ROUTED,
        authMethods: ["passkey", "code"],
        push: true,
        isTypeScript,
        ui,
      },
      { ...EVERYTHING, languages: [], isTypeScript, ui },
      { ...EVERYTHING, isTypeScript, ui },
      { ...EVERYTHING, transitions: ui, isTypeScript, ui },
      { ...EVERYTHING, auth: false, transitions: ui, isTypeScript, ui },
      { ...EVERYTHING, mobile: false, transitions: ui, isTypeScript, ui },
      { ...NOTHING, auth: false, pwa: true, isTypeScript, ui },
      {
        ...NOTHING,
        auth: false,
        languages: ["it"],
        pwa: true,
        isTypeScript,
        ui,
      },
      { ...EVERYTHING, auth: false, push: false, isTypeScript, ui },
      { ...ROUTED, languages: ["it"], pwa: true, isTypeScript, ui },
      { ...ROUTED, analytics: true, pwa: true, isTypeScript, ui },
    ]),
  )

  it.each(apps.map((app) => [nameOf(app), app]))(
    "comes out formatted: %s",
    async (_, app) => {
      const messy = []
      for (const [file, source] of Object.entries(scaffold(app))) {
        if (!/\.(js|ts|css|json)$/.test(file)) continue
        if (!(await check(source, { ...STYLE, filepath: file }))) {
          messy.push(file)
        }
      }
      expect(messy).toEqual([])
    },
  )
})

function nameOf(app) {
  return Object.entries(app)
    .filter(([key, value]) => NOTHING[key] !== value)
    .map(([key, value]) => (value === true ? key : `${key}=${value}`))
    .join(" ")
}
