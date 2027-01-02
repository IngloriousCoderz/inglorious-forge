import fs from "fs"
import os from "os"
import path from "path"
import { check } from "prettier"
import { afterEach, describe, expect, it } from "vitest"

import { addAppFeatures } from "./app.js"
import { AUTH_TEXTS } from "./auth-texts.js"
import { LANGUAGES, UPDATE_TEXTS } from "./features.js"
import { PROFILE_TEXTS } from "./profile-texts.js"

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

function scaffold(options) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "create-app-"))
  targets.push(dir)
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

    expect(files[main]).toContain("${UpdateBar.render(api)}")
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
