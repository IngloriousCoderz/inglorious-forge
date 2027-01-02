#!/usr/bin/env node

import fs from "fs"
import ora from "ora"
import { EOL } from "os"
import path from "path"
import { fileURLToPath } from "url"

import { addAppFeatures } from "./lib/app.js"
import { prompt as prompts } from "./lib/ask.js"
import { addAuthSupport } from "./lib/auth.js"
import { pinCdnVersions } from "./lib/cdn.js"
import { addCiSupport } from "./lib/ci.js"
import { parseCliOptions } from "./lib/cli.js"
import {
  INDENTATION,
  USER_ARG_START_INDEX,
  VITE_APP_TEMPLATES,
} from "./lib/constants.js"
import { addDependabot } from "./lib/dependabot.js"
import { addEdgeSupport, pinEdgeImports } from "./lib/edge.js"
import { SYNTAXES, TEMPLATES } from "./lib/features.js"
import { copyDir } from "./lib/file.js"
import {
  addFirebaseSupport,
  keepSupabaseOutOfTypeScript,
} from "./lib/firebase.js"
import { addGitHooks } from "./lib/hooks.js"
import { displayNameOf, validateAppName } from "./lib/identity.js"
import { addLiveUpdateSupport } from "./lib/live-update.js"
import { addMobileSupport } from "./lib/mobile.js"
import { addNativeUpdateSupport } from "./lib/native-update.js"
import { addPnpmSettings } from "./lib/pnpm.js"
import { addPwaSupport } from "./lib/pwa.js"
import { askAppFeatures } from "./lib/questions.js"
import { addReleaseSupport } from "./lib/release.js"
import { installSkills, skillsCommand, skillsFor } from "./lib/skills.js"
import { addSupabaseConfig } from "./lib/supabase.js"
import { addTestSupport } from "./lib/testing.js"
import { pinWorkspaceVersions } from "./lib/versions.js"

const CDN_PACKAGES = [
  "@inglorious/utils",
  "@inglorious/store",
  "@inglorious/web",
]

async function main() {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const templatesRoot = path.join(__dirname, "../templates")
  const cliOptions = parseCliOptions(process.argv.slice(USER_ARG_START_INDEX))
  validateChoice("template", cliOptions.template, TEMPLATES)
  validateChoice("syntax", cliOptions.syntax, SYNTAXES)

  let canceled = false

  const onCancel = () => {
    canceled = true
    return false
  }

  const answers = await prompts(
    [
      {
        type: cliOptions.projectName ? null : "text",
        name: "projectName",
        message: "What is your project named?",
        initial: "my-app",
      },
      {
        type: cliOptions.template ? null : "select",
        name: "baseTemplate",
        message: "Select a template",
        choices: toChoices(TEMPLATES),
      },
    ],
    { onCancel },
  )

  if (canceled) {
    console.log("Operation canceled.")
    return
  }

  const projectName = cliOptions.projectName ?? answers.projectName
  const baseTemplate = cliOptions.template ?? answers.baseTemplate
  const appName = cliOptions.appName ?? displayNameOf(projectName)
  const appNameError = validateAppName(appName)
  if (appNameError !== true) throw new Error(`--app-name: ${appNameError}`)

  let renderer = "lit-html"

  if (baseTemplate !== "minimal") {
    const { selectedRenderer } = await prompts(
      {
        type: cliOptions.syntax ? null : "select",
        name: "selectedRenderer",
        message: "Select a rendering syntax",
        choices: toChoices(SYNTAXES),
      },
      { onCancel },
    )

    if (canceled) {
      console.log("Operation canceled.")
      return
    }

    renderer = cliOptions.syntax ?? selectedRenderer
  } else if (cliOptions.syntax && cliOptions.syntax !== "lit-html") {
    console.warn("The minimal template is only available with lit-html.")
  }

  let features = {
    ui: false,
    routing: false,
    icons: [],
    languages: [],
    mobile: false,
    appId: null,
    ci: false,
    pwa: false,
    analytics: false,
    auth: false,
    authMethods: [],
    push: false,
  }

  if (VITE_APP_TEMPLATES.has(baseTemplate)) {
    features = await askAppFeatures(cliOptions, projectName)

    if (!features) {
      console.log("Operation canceled.")
      return
    }
  } else if (
    cliOptions.pwa ||
    cliOptions.mobile ||
    cliOptions.ci ||
    cliOptions.analytics ||
    cliOptions.auth ||
    cliOptions.push
  ) {
    console.warn(
      "PWA, mobile, CI, analytics, sign-in and push options are only available for JavaScript and TypeScript Vite app templates.",
    )
  }

  let withSkills = false

  if (baseTemplate !== "minimal") {
    const { addSkills } = await prompts(
      {
        type: cliOptions.skills === null ? "confirm" : null,
        name: "addSkills",
        message: "Add agent skills for coding agents? (Claude Code, Codex...)",
        initial: true,
      },
      { onCancel },
    )

    if (canceled) {
      console.log("Operation canceled.")
      return
    }

    withSkills = cliOptions.skills ?? addSkills
  } else if (cliOptions.skills) {
    console.warn("Agent skills are not available for the minimal template.")
  }

  const spinner = ora(`Creating project "${projectName}"...`).start()

  try {
    const targetDir = path.join(process.cwd(), projectName)

    let templateName = baseTemplate
    if (baseTemplate !== "minimal" && renderer !== "lit-html") {
      templateName = `${baseTemplate}-${renderer}`
    }

    const templateDir = path.join(templatesRoot, templateName)
    copyDir(templateDir, targetDir)

    const readmePath = path.join(targetDir, "README.md")
    if (fs.existsSync(readmePath)) {
      let readme = fs.readFileSync(readmePath, "utf-8")
      readme = readme.replace(/# my-app/, `# ${projectName}`)
      fs.writeFileSync(readmePath, readme)
    }

    if (VITE_APP_TEMPLATES.has(baseTemplate)) setPageTitle(targetDir, appName)

    if (baseTemplate === "minimal") {
      pinCdnVersions(targetDir, CDN_PACKAGES, (name) => {
        spinner.text = `Fetching latest version of ${name}...`
      })
      spinner.succeed(`Created ${projectName} at ${targetDir}`)
      console.log(`\nNext steps:`)
      console.log(`  cd ${projectName}`)
      console.log(`  npx serve`)
      return
    }

    const pkgPath = path.join(targetDir, "package.json")
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"))
    pkg.name = projectName

    addDependabot(targetDir)
    addPnpmSettings(targetDir, {
      firebase: features.analytics || features.push,
    })

    const hasAppFeatures =
      features.ui ||
      features.pwa ||
      features.mobile ||
      features.routing ||
      Boolean(features.icons.length) ||
      Boolean(features.languages.length) ||
      features.analytics ||
      features.auth ||
      features.push

    if (hasAppFeatures) {
      spinner.text = "Adding app features..."
      addAppFeatures(targetDir, pkg, {
        ...features,
        projectName,
        appName,
        isTypeScript: baseTemplate === "ts",
        renderer,
      })
    }

    if (VITE_APP_TEMPLATES.has(baseTemplate)) addReleaseSupport(targetDir, pkg)

    if (features.pwa) {
      spinner.text = "Adding PWA support..."
      addPwaSupport(targetDir, pkg, appName, { push: features.push })
    }

    if (features.mobile) {
      spinner.text = "Adding Capacitor support..."
      addMobileSupport(
        targetDir,
        pkg,
        { appId: features.appId, appName },
        templatesRoot,
        {
          routing: features.routing,
          photo: features.auth && features.routing && features.ui,
          authMethods: features.authMethods,
        },
      )
      if (features.ci) addCiSupport(targetDir)
    }

    if (features.analytics || features.push) {
      spinner.text = "Adding Firebase support..."
      addFirebaseSupport(targetDir, pkg, { ...features, templatesRoot })
    }

    if (features.auth) {
      spinner.text = "Adding sign-in..."
      addAuthSupport(targetDir, pkg, templatesRoot, {
        mobile: features.mobile,
        ui: features.ui,
        routing: features.routing,
        push: features.push,
        authMethods: features.authMethods,
      })
      keepSupabaseOutOfTypeScript(targetDir)
    }

    if (features.auth || features.push) {
      addSupabaseConfig(targetDir, {
        auth: features.auth,
        authMethods: features.authMethods,
        push: features.push,
        mobile: features.mobile,
        appName,
        appId: features.appId,
      })
      addEdgeSupport(targetDir, pkg)
    }

    if (features.mobile && features.push) {
      addNativeUpdateSupport(targetDir, templatesRoot)
      addLiveUpdateSupport(
        targetDir,
        pkg,
        { appId: features.appId, appName },
        templatesRoot,
        { authMethods: features.authMethods },
      )
    }

    if (VITE_APP_TEMPLATES.has(baseTemplate)) {
      addTestSupport(targetDir, pkg, {
        isTypeScript: baseTemplate === "ts",
        renderer,
        routing: features.routing,
        hasAppFeatures,
        i18n: Boolean(features.languages.length),
        supabase: features.push || features.auth,
      })
    }

    addGitHooks(targetDir, pkg)

    pinWorkspaceVersions(pkg, (name) => {
      spinner.text = `Fetching latest version of ${name}...`
    })

    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, INDENTATION) + EOL)
    pinEdgeImports(targetDir, pkg.dependencies?.["@inglorious/supabase"])

    spinner.succeed(`Created ${projectName} at ${targetDir}`)

    if (withSkills) {
      const skills = skillsFor({ baseTemplate, renderer, ...features })
      if (!installSkills(targetDir, skills)) {
        console.warn(`\nCould not add the agent skills. To retry, run:`)
        console.warn(`  cd ${projectName}`)
        console.warn(`  ${skillsCommand(skills)}`)
      }
    }

    console.log(`\nNext steps:`)
    console.log(`  cd ${projectName}`)
    console.log(`  git init`)
    console.log(`  pnpm install`)
    console.log(`  pnpm dev`)
  } catch (error) {
    spinner.fail("Operation failed.")
    console.error(error)
  }
}

function setPageTitle(targetDir, appName) {
  const htmlPath = path.join(targetDir, "index.html")
  if (!fs.existsSync(htmlPath)) return
  const page = fs.readFileSync(htmlPath, "utf-8")
  fs.writeFileSync(
    htmlPath,
    page.replace(/<title>.*<\/title>/, `<title>${appName}</title>`),
  )
}

function toChoices(options) {
  return Object.entries(options).map(([value, option]) => ({
    value,
    ...option,
  }))
}

function validateChoice(flag, value, options) {
  if (value !== null && !options[value]) {
    throw new Error(
      `Unknown ${flag} "${value}". Choose one of: ${Object.keys(options).join(", ")}.`,
    )
  }
}

main().catch((e) => {
  console.error(e)
})
