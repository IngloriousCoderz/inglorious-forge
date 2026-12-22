import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import process from "node:process"
import { pathToFileURL } from "node:url"

const CAPACITOR_CONFIG_FILES = [
  "capacitor.config.ts",
  "capacitor.config.js",
  "capacitor.config.json",
]
const PUSH_PLUGIN = "@capacitor-firebase/messaging"
const ANALYTICS_PLUGIN = "@capacitor-firebase/analytics"
const USER_DEFAULTS = {
  NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
  NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
}
// Plugins that call Apple's required-reason APIs without a privacy manifest of
// their own, so the app has to declare them.
const PLUGIN_API_TYPES = {
  "@capawesome/capacitor-live-update": [USER_DEFAULTS],
}

/**
 * Everything `configure` and `assets` act on: the app's id and name and the
 * passkeys' domains from the Capacitor config, the `native` settings from
 * `package.json`, and the Firebase plugins the app depends on.
 *
 * @param {string} root The project's folder.
 * @param {NodeJS.ProcessEnv} [env] Capacitor hands its config to hooks here.
 * @returns {Promise<import("../types/index.d.ts").ProjectSettings>}
 */
export async function readSettings(root, env = process.env) {
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"))
  const capacitor = env.CAPACITOR_CONFIG
    ? JSON.parse(env.CAPACITOR_CONFIG)
    : await importCapacitorConfig(root)
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies }
  const native = pkg.native ?? {}

  return {
    root,
    appId: capacitor.appId,
    appName: capacitor.appName,
    webDir: capacitor.webDir ?? "www",
    appLinks: native.appLinks?.domain
      ? normalizeAppLinks(native.appLinks)
      : null,
    passkeyDomains: passkeyDomains(capacitor.plugins?.CapacitorPasskey),
    urlSchemes: native.urlSchemes ?? [],
    ios: {
      teamId: null,
      infoPlist: {},
      entitlements: {},
      privacyManifest: null,
      ...native.ios,
    },
    android: { sha256: [], permissions: [], ...native.android },
    assets: native.assets ?? {},
    hasPush: PUSH_PLUGIN in dependencies,
    hasAnalytics: ANALYTICS_PLUGIN in dependencies,
    accessedApiTypes: Object.entries(PLUGIN_API_TYPES)
      .filter(([plugin]) => plugin in dependencies)
      .flatMap(([, types]) => types),
  }
}

async function importCapacitorConfig(root) {
  const file = CAPACITOR_CONFIG_FILES.map((name) => path.join(root, name)).find(
    (candidate) => existsSync(candidate),
  )
  if (!file) {
    throw new Error(`No Capacitor config found in ${root}`)
  }
  if (file.endsWith(".json")) {
    return JSON.parse(readFileSync(file, "utf8"))
  }
  const { default: config } = await import(pathToFileURL(file).href)
  return config
}

// The domains `@capgo/capacitor-passkey` signs in for: its `origin`'s and its
// `domains`.
function passkeyDomains({ origin, domains = [] } = {}) {
  const hosts = [hostOf(origin), ...domains].filter(Boolean)
  return [...new Set(hosts)]
}

function hostOf(origin) {
  if (!origin) return null
  try {
    return new URL(origin).hostname
  } catch {
    return null
  }
}

function normalizeAppLinks({ domain, paths = ["/*"], exclude = [] }) {
  return { domain, paths, exclude }
}
