#!/usr/bin/env node
import process from "node:process"

const USAGE = `Usage: inglorious-capacitor <command>

  configure            Apply the "native" settings in package.json to the
                       native projects (runs after every cap sync)
  version              Copy the version in package.json into the native
                       projects and raise their shared build number
  passkey-origins      Print the origins Supabase Auth (or another WebAuthn
                       server) must accept for the app's passkeys
  dev <ios|android> [--port=5173] [cap run options]
                       Run the app on a device or emulator with live reload
                       from the Vite dev server
  assets [--ios] [--android]
                       Make the app icons and splash screens from the logo
  listing-assets       Capture store screenshots of the running app, and make
                       Google Play's feature graphic and icon (listing.config.js)
  screenshots [scenario...]
                       Play moments of the game in Chrome and save screenshots,
                       failing on page errors (screenshots.config.js)`

const FIRST_ARGUMENT = 2
const SUCCESS = 0
const FAILURE = 1

const [command, ...flags] = process.argv.slice(FIRST_ARGUMENT)

try {
  if (command === "configure") {
    const { configure } = await import("../src/configure/index.js")
    const platforms = await configure()
    if (platforms.length) console.log(`Configured ${platforms.join(" and ")}`)
  } else if (command === "version") {
    const { nativeVersion } = await import("../src/version/index.js")
    const { name, version, build } = nativeVersion()
    console.log(`${name} ${version}, build ${build}`)
  } else if (command === "passkey-origins") {
    const { passkeyOrigins } = await import("../src/passkey-origins/index.js")
    const origins = await passkeyOrigins()
    console.log(
      origins.length
        ? origins.join("\n")
        : "No passkey origin or signing key in the settings",
    )
  } else if (command === "dev") {
    const { dev } = await import("../src/dev/index.js")
    const [platform, ...rest] = flags
    const portFlag = rest.find((flag) => flag.startsWith("--port="))
    process.exitCode = await dev({
      platform,
      port: portFlag ? Number(portFlag.slice("--port=".length)) : undefined,
      args: rest.filter((flag) => flag !== portFlag),
    })
  } else if (command === "assets") {
    const { assets } = await import("../src/assets/index.js")
    await assets({ platforms: flags.map((flag) => flag.replace(/^--/, "")) })
  } else if (command === "screenshots") {
    const { screenshots } = await import("../src/screenshots/index.js")
    await screenshots({ names: flags, log: console.log })
  } else if (command === "listing-assets") {
    const { listingAssets } = await import("../src/listing-assets/index.js")
    console.log(`Listing assets in ${await listingAssets()}`)
  } else {
    console.log(USAGE)
    process.exitCode = command ? FAILURE : SUCCESS
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = FAILURE
}
