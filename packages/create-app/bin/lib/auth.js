import fs from "fs"
import { EOL } from "os"
import path from "path"

import { AUTH_TEXTS } from "./auth-texts.js"
import { copyDir, stampMigration } from "./file.js"
import { importBlock } from "./imports.js"
import {
  element,
  ifReturn,
  importPath,
  indent,
  LINE_WIDTH,
  namedImport,
  prop,
  returnHtml,
  voidElement,
} from "./source.js"

export const AUTH_METHODS = {
  password: {
    title: "Email and password",
    description: "With password reset and a code to confirm the email",
  },
  code: {
    title: "Code by email",
    description: "No password: a code sent by email signs in",
  },
  google: {
    title: "Google",
    description: "In the browser and the native app; on iOS, Apple too",
  },
  apple: {
    title: "Apple",
    description: "On iOS and the web, not in the Android app",
  },
  microsoft: {
    title: "Microsoft",
    description: "Work, school and personal accounts, through the browser",
  },
  facebook: {
    title: "Facebook",
    description: "Through the browser",
  },
  linkedin: {
    title: "LinkedIn",
    description: "Through the browser",
  },
  github: {
    title: "GitHub",
    description: "Through the browser",
  },
  discord: {
    title: "Discord",
    description: "Through the browser",
  },
  passkey: {
    title: "Passkey",
    description: "Added from the profile once signed in another way",
  },
}

const EMAIL_METHODS = ["password", "code"]
const METHOD_INDENT = 2
// The app's own picker is behind the sign-in.
const LANGUAGE_AT_SIGN_IN = `
    \${when(
      entity.step === "email",
      () =>
        html\`<div class="app-auth-language">
          \${LanguagePicker.render(api)}
        </div>\`,
    )}`
export const ID_TOKEN_PROVIDERS = ["google", "apple"]
export const REDIRECT_PROVIDERS = [
  "microsoft",
  "facebook",
  "linkedin",
  "github",
  "discord",
]
// Supabase's names for them, in config.toml and its dashboard.
export const SUPABASE_PROVIDERS = {
  google: "google",
  apple: "apple",
  microsoft: "azure",
  facebook: "facebook",
  linkedin: "linkedin_oidc",
  github: "github",
  discord: "discord",
}

/**
 * Why the sign-in methods don't fit together, or null.
 *
 * @param {string[]} methods - Keys of AUTH_METHODS.
 * @param {{ mobile: boolean }} options
 */
export function authMethodsError(methods, { mobile }) {
  const has = (method) => methods.includes(method)
  const hasEmail = EMAIL_METHODS.some(has)
  const others = ["google", ...REDIRECT_PROVIDERS].filter(has)
  if (!hasEmail && !others.length && !has("apple")) {
    return "--auth-methods needs password, code or a provider: a passkey is added to an account already signed in."
  }
  if (mobile && others.length && !has("apple")) {
    return `--auth-methods=${others.join(",")} needs apple too with --mobile: the App Store asks an app that signs in with another company's account to offer Sign in with Apple (rule 4.8).`
  }
  if (mobile && !hasEmail && !others.length) {
    return "--auth-methods needs password, code or a provider other than apple with --mobile: the Android app offers no Sign in with Apple."
  }
  return null
}

/**
 * The source files of sign-in: the adapter over Supabase Auth and the `Auth`
 * type with its screen. The screen is lit-html in every syntax, like the
 * prompts: src/main renders it instead of the app while nobody is signed in.
 * Without routing, the app bar renders its account actions; with it, they are
 * on the pages of profile.js.
 */
export function authFiles(app) {
  return {
    [`src/api/auth.${app.ext}`]: adapterSource(app),
    [`${app.layout.auth}/index.${app.ext}`]: screenSource(app),
  }
}

/**
 * Adds what sign-in needs outside src/: the Edge Function that erases an
 * account, the email templates with the codes and the script that sends them
 * to the hosted project, and the setup in the README.
 * With Apple, the Edge Function and the table that keep Apple's tokens, which
 * erasing the account revokes.
 */
export function addAuthSupport(
  targetDir,
  pkg,
  templatesRoot,
  { mobile, ui, routing, push, authMethods = [] },
) {
  pkg.scripts ??= {}
  pkg.scripts["emails:push"] = "inglorious-supabase email-templates"
  copyDir(path.join(templatesRoot, "features/auth"), targetDir)
  if (authMethods.includes("apple")) addAppleTokens(targetDir, templatesRoot)
  if (routing) addProfileTables(targetDir, templatesRoot, { ui, push })
  const readmePath = path.join(targetDir, "README.md")
  if (!fs.existsSync(readmePath)) return
  const readme = fs.readFileSync(readmePath, "utf-8")
  fs.writeFileSync(
    readmePath,
    `${readme.trimEnd()}${EOL}${EOL}${authSection({ mobile, ui, routing, push, authMethods })}${EOL}`,
  )
}

export function authCatalogue(language) {
  return AUTH_TEXTS[language]
}

// Apple's tokens are kept, for erasing the account to revoke them.
function adapterOptions(app, { isInline = false } = {}) {
  if (!app.providers.includes("apple")) return "{ captcha }"
  return isInline
    ? '{ captcha, appleTokenFunction: "apple-token" }'
    : `{
  captcha,
  appleTokenFunction: "apple-token",
}`
}

function addAppleTokens(targetDir, templatesRoot) {
  copyDir(path.join(templatesRoot, "features/auth-apple"), targetDir)
  stampMigration(targetDir, "apple_tokens.sql")
  const erasePath = path.join(
    targetDir,
    "supabase/functions/erase-account/index.ts",
  )
  const erase = fs.readFileSync(erasePath, "utf-8")
  fs.writeFileSync(
    erasePath,
    erase
      .replace(
        "import {\n  currentUser,",
        "import {\n  appleKeyFromEnv,\n  currentUser,",
      )
      .replace(
        "{ buckets: USER_BUCKETS }",
        "{\n      buckets: USER_BUCKETS,\n      apple: appleKeyFromEnv(),\n    }",
      ),
  )
}

function addProfileTables(targetDir, templatesRoot, { ui, push }) {
  copyDir(path.join(templatesRoot, "features/profile"), targetDir)
  stampMigration(targetDir, "profiles.sql")
  if (!ui) return
  copyDir(path.join(templatesRoot, "features/profile-photo"), targetDir)
  stampMigration(targetDir, "avatars.sql")
  // After push.sql, whose trigger it makes ask first.
  if (push) {
    copyDir(path.join(templatesRoot, "features/push-kinds"), targetDir)
    stampMigration(targetDir, "push_kinds.sql")
  }
  const erasePath = path.join(
    targetDir,
    "supabase/functions/erase-account/index.ts",
  )
  const erase = fs.readFileSync(erasePath, "utf-8")
  fs.writeFileSync(
    erasePath,
    erase.replace(
      "const USER_BUCKETS: string[] = []",
      'const USER_BUCKETS = ["avatars"]',
    ),
  )
}

function adapterSource(app) {
  const imports = []
  if (app.hasPasskey && app.mobile) {
    imports.push('import { CapacitorPasskey } from "@capgo/capacitor-passkey"')
  }
  if (app.socialLogin) {
    imports.push('import { SocialLogin } from "@capgo/capacitor-social-login"')
  }
  imports.push(
    'import { createCaptcha, supabaseAuth } from "@inglorious/supabase"',
    'import { supabase } from "./supabase"',
  )
  if (app.push) imports.push('import { signOut } from "./push"')

  const adapter = app.push
    ? `// Signing out unregisters this device's push token first.
export const authAdapter = {
  ...supabaseAuth(supabase, ${adapterOptions(app, { isInline: true })}),
  signOut,
}`
    : `export const authAdapter = supabaseAuth(supabase, ${adapterOptions(app)})`

  return `${importBlock(imports)}

// Without a site key, as on a local stack, it asks for no CAPTCHA.
const captcha = createCaptcha({
  siteKey: import.meta.env.VITE_TURNSTILE_SITE_KEY,
  element: "captcha",
})

${adapter}
${socialLoginSource(app)}${passkeySource(app)}`
}

function socialLoginSource(app) {
  if (!app.socialLogin) return ""
  const providers = []
  if (app.providers.includes("google")) {
    const ios = app.mobile
      ? `
    iOSClientId: import.meta.env.VITE_GOOGLE_IOS_CLIENT_ID,
    // Only the ID token is needed, not access to Google's APIs.
    skipAuthOnlyAuthorizationAfterSignIn: true,`
      : ""
    providers.push(`  google: {
    webClientId: import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID,${ios}
    redirectUrl: location.origin,
  },`)
  }
  if (app.providers.includes("apple")) {
    providers.push(`  apple: {
    clientId: import.meta.env.VITE_APPLE_SERVICES_ID,
    redirectUrl: location.origin,
  },`)
  }
  if (app.callbackScheme) {
    providers.push(`  // native.urlSchemes registers it: the system browser comes back to it.
  callbackScheme: "${app.callbackScheme}",`)
  }
  const popup = app.providers.length
    ? `// In the browser, the provider's popup comes back to this address, which its
// console must list.
`
    : ""
  return `
${popup}export const socialLogin = {
  plugin: SocialLogin,
${providers.join("\n")}
}
`
}

function passkeySource(app) {
  if (!app.hasPasskey || !app.mobile) return ""
  return `
// The browser's WebAuthn, for passkeys in the native app.
export const passkey = { plugin: CapacitorPasskey }
`
}

function screenSource(app) {
  const ts = app.isTypeScript
  const hasPassword = app.authMethods.includes("password")
  const hasCode = app.authMethods.includes("code")
  const hasEmail = hasPassword || hasCode
  const hasLinking = Boolean(linkable(app).length)
  const hasOtherWays = hasLinking || app.hasPasskey
  // The profile pages hold what the app bar does without routing.
  const isPage = app.hasProfile
  const hasLogos = app.ui && hasLinking
  const english = AUTH_TEXTS.en

  const value = (key) =>
    app.i18n ? `t("auth.${key}")` : JSON.stringify(english[key])
  const text = (key) => (app.i18n ? `\${t("auth.${key}")}` : english[key])
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const event = (name) => `\`#\${entity.id}:${name}\``
  const notify = (name) => `api.notify(${event(name)})`
  const sentTo = app.i18n
    ? '${t("auth.codeSent", { email: entity.email })}'
    : english.codeSent.replace("{{email}}", "${entity.email}")
  const isBusy = 'entity.status === "loading"'
  const failure = isPage ? "error" : "entity.error"
  const errorWords = app.i18n
    ? `t(\`auth.errors.\${${failure}}\`)`
    : `ERRORS[${failure}]`
  const describe = app.hasPhoto ? "errorText(error)" : errorWords

  const input = (props) => {
    if (app.ui) {
      const lines = Object.entries(props).map(
        ([name, propValue]) => `      ${name}: ${propValue},`,
      )
      return `    \${Input.render({
${lines.join("\n")}
    })}`
    }
    const attributes = [
      `name=${props.name}`,
      `type=${props.inputType}`,
      ...(props.autocomplete ? [`autocomplete=${props.autocomplete}`] : []),
      ...(props.inputMode ? [`inputmode=${props.inputMode}`] : []),
      "required",
      ...(props.value ? [`.value=\${${props.value}}`] : []),
    ]
    return `    <label>
      \${${props.label}}
${voidElement("      ", "input", attributes)}
    </label>`
  }

  const submit = (key) =>
    app.ui
      ? `    \${Button.render({
      buttonType: "submit",
      color: "primary",
      isFullWidth: true,
      isDisabled: ${isBusy},
      children: ${value(key)},
    })}`
      : element(
          "    ",
          "button",
          [`?disabled=\${${isBusy}}`],
          `\${${isBusy} ? ${value("wait")} : ${value(key)}}`,
        )

  const action = (key, name) =>
    app.ui
      ? `    \${Button.render({
      variant: "ghost",
      onClick: () => ${notify(name)},
      children: ${value(key)},
    })}`
      : element(
          "    ",
          "button",
          ['type="button"', `@click=\${() => ${notify(name)}}`],
          text(key),
        )

  const changeEmail = action("change", "back")

  const form = (name, submitted, body) => `function ${name}Step(${params}) {
  return html\`<form
    @submit=\${onSubmit((data) =>
      ${submitted},
    )}
  >
${body}
  </form>\`
}`

  const send = (name, payload) =>
    typeof payload === "string"
      ? `api.notify(${event(name)}, ${payload})`
      : `api.notify(${event(name)}, {
${payload.map((field) => `        ${field},`).join("\n")}
      })`

  const passwordInput = (autocomplete) =>
    input({
      name: '"password"',
      inputType: '"password"',
      label: value(
        autocomplete === "new-password" ? "newPassword" : "password",
      ),
      ...(autocomplete === "new-password" && app.ui
        ? { hint: value("passwordHint") }
        : {}),
      autocomplete: `"${autocomplete}"`,
      isRequired: "true",
      isFullWidth: "true",
    })

  const hint = "    ${usernameHint(entity)}"

  const codeInput = input({
    name: '"code"',
    inputType: '"text"',
    label: value("code"),
    inputMode: '"numeric"',
    autocomplete: '"one-time-code"',
    isRequired: "true",
    isFullWidth: "true",
  })

  const otherWaysCall = hasOtherWays ? "\n    ${otherWays(entity, api)}" : ""
  const steps = [
    hasEmail
      ? form(
          "email",
          send("emailSubmit", 'field(data, "email")'),
          `    <h1>${text("title")}</h1>
${input({
  name: '"email"',
  inputType: '"email"',
  label: value("email"),
  value: "entity.email",
  autocomplete: '"email"',
  isRequired: "true",
  isFullWidth: "true",
})}
${submit("continue")}${otherWaysCall}`,
        )
      : `function emailStep(${params}) {
  return html\`<div class="app-auth-ways">
    <h1>${text("title")}</h1>${otherWaysCall}
  </div>\`
}`,
  ]
  const stepNames = ["email"]

  if (hasPassword) {
    stepNames.push("password", "signUp", "reset")
    const codeOffer = hasCode ? `\n${action("codeOffer", "codeRequest")}` : ""
    steps.push(
      form(
        "password",
        send("signInSubmit", 'field(data, "password")'),
        `    <h1>${text("title")}</h1>
    <p>\${entity.email}</p>
${hint}
${passwordInput("current-password")}
${submit("signIn")}
${action("forgot", "resetRequest")}
${action("signUpOffer", "signUpShow")}${codeOffer}
${changeEmail}`,
      ),
      form(
        "signUp",
        send("signUpSubmit", ['password: field(data, "password")']),
        `    <h1>${text("signUpTitle")}</h1>
    <p>\${entity.email}</p>
${hint}
${passwordInput("new-password")}
${submit("signUp")}
${action("signInOffer", "signInShow")}
${changeEmail}`,
      ),
      form(
        "reset",
        send("resetSubmit", [
          'code: field(data, "code")',
          'password: field(data, "password")',
        ]),
        `    <h1>${text("resetTitle")}</h1>
    <p>${sentTo}</p>
${hint}
${codeInput}
${passwordInput("new-password")}
${submit("reset")}
    \${resendAction(entity, api)}
${changeEmail}`,
      ),
    )
  }

  if (hasEmail) {
    stepNames.push("code")
    steps.push(
      form(
        "code",
        send("codeSubmit", 'field(data, "code")'),
        `    <h1>${text("codeTitle")}</h1>
    <p>${sentTo}</p>
${codeInput}
${submit("continue")}
    \${resendAction(entity, api)}
${changeEmail}`,
      ),
    )
  }

  // With --ui, each step is a SignInForm.
  const uiInput = (field, indent) => {
    if (typeof field === "string") return field
    const { component = "Input", ...props } = field
    const lines = Object.entries(props).map(([name, propValue]) => {
      const text =
        typeof propValue === "function" ? propValue(indent) : propValue
      return `${indent}  ${name}: ${text},`
    })
    return `${component}.render({\n${lines.join("\n")}\n${indent}})`
  }
  const uiPasswordInput = (autocomplete) => ({
    component: "PasswordInput",
    name: '"password"',
    label: value(autocomplete === "new-password" ? "newPassword" : "password"),
    ...(autocomplete === "new-password" ? { hint: value("passwordHint") } : {}),
    autocomplete: `"${autocomplete}"`,
    isRequired: "true",
    isFullWidth: "true",
    isVisible: "entity.isPasswordVisible",
    ...(app.i18n ? { toggleLabel: value("showPassword") } : {}),
    onVisibilityToggle: (indent) => `(isVisible) =>
${indent}    api.notify(\`#\${entity.id}:passwordVisibilityChange\`, isVisible)`,
  })
  const uiHint = "usernameHint(entity)"
  const uiCodeInput = {
    name: '"code"',
    inputType: '"text"',
    label: value("code"),
    inputMode: '"numeric"',
    autocomplete: '"one-time-code"',
    isRequired: "true",
    isFullWidth: "true",
  }
  const uiAction = (key, name) => `      {
        label: ${value(key)},
        onClick: () => ${notify(name)},
      },`
  const uiResend = `      {
        label: entity.isCodeResent ? ${value("resent")} : ${value("resend")},
        isDisabled: entity.isCodeResent,
        onClick: () => ${notify("codeResend")},
      },`
  const sentToValue = app.i18n
    ? 't("auth.codeSent", { email: entity.email })'
    : `\`${english.codeSent.replace("{{email}}", "${entity.email}")}\``
  const signInForm = ({
    title,
    message,
    fields,
    submitKey,
    submitted,
    actions = [],
    hasBack = true,
  }) => {
    const [first, ...rest] = fields
    const children = !rest.length
      ? `    children: ${uiInput(first, "    ")},`
      : `    children: [
${fields.map((field) => `      ${uiInput(field, "      ")},`).join("\n")}
    ],`
    return [
      `    title: ${value(title)},`,
      ...(message ? [`    message: ${message},`] : []),
      ...(hasBack
        ? [
            `    backLabel: ${value("change")},`,
            `    onBack: () => ${notify("back")},`,
          ]
        : []),
      children,
      `    submitLabel: ${value(submitKey)},`,
      `    busyLabel: ${value("wait")},`,
      `    isBusy: ${isBusy},`,
      ...(actions.length
        ? [`    actions: [\n${actions.join("\n")}\n    ],`]
        : []),
      `    onSubmit: (data) =>\n      ${submitted},`,
    ].join("\n")
  }
  const uiStep = (name, form) => `function ${name}Step(${params}) {
  return SignInForm.render({
${signInForm(form)}
  })
}`
  const uiSteps = [
    hasEmail
      ? `function emailStep(${params}) {
  return html\`\${SignInForm.render({
${signInForm({
  title: "title",
  fields: [
    {
      name: '"email"',
      inputType: '"email"',
      label: value("email"),
      value: "entity.email",
      autocomplete: '"email"',
      isRequired: "true",
      isFullWidth: "true",
    },
  ],
  submitKey: "continue",
  submitted: send("emailSubmit", 'field(data, "email")'),
  hasBack: false,
})}
  })}${hasOtherWays ? "\n  ${otherWays(entity, api)}" : ""}\`
}`
      : `function emailStep(${params}) {
  return Flex.render({
    direction: "column",
    gap: "md",
    children: [
      Typography.render({ variant: "h1", children: ${value("title")} }),${hasOtherWays ? "\n      otherWays(entity, api)," : ""}
    ],
  })
}`,
  ]
  if (hasPassword) {
    uiSteps.push(
      uiStep("password", {
        title: "title",
        message: "entity.email",
        fields: [uiHint, uiPasswordInput("current-password")],
        submitKey: "signIn",
        submitted: send("signInSubmit", 'field(data, "password")'),
        actions: [
          uiAction("forgot", "resetRequest"),
          uiAction("signUpOffer", "signUpShow"),
          ...(hasCode ? [uiAction("codeOffer", "codeRequest")] : []),
        ],
      }),
      uiStep("signUp", {
        title: "signUpTitle",
        message: "entity.email",
        fields: [uiHint, uiPasswordInput("new-password")],
        submitKey: "signUp",
        submitted: send("signUpSubmit", ['password: field(data, "password")']),
        actions: [uiAction("signInOffer", "signInShow")],
      }),
      uiStep("reset", {
        title: "resetTitle",
        message: sentToValue,
        fields: [uiHint, uiCodeInput, uiPasswordInput("new-password")],
        submitKey: "reset",
        submitted: send("resetSubmit", [
          'code: field(data, "code")',
          'password: field(data, "password")',
        ]),
        actions: [uiResend],
      }),
    )
  }
  if (hasEmail) {
    uiSteps.push(
      uiStep("code", {
        title: "codeTitle",
        message: sentToValue,
        fields: [uiCodeInput],
        submitKey: "continue",
        submitted: send("codeSubmit", 'field(data, "code")'),
        actions: [uiResend],
      }),
    )
  }

  const imports = []
  if (app.ui) {
    imports.push(
      'import { Alert } from "@inglorious/ui/alert"',
      ...(isPage
        ? []
        : [
            'import { Button } from "@inglorious/ui/button"',
            'import { ConfirmDialog } from "@inglorious/ui/confirm-dialog"',
          ]),
    )
    if (!hasEmail || !isPage) {
      imports.push('import { Flex } from "@inglorious/ui/flex"')
    }
    if (!hasEmail) {
      imports.push('import { Typography } from "@inglorious/ui/typography"')
    }
    if (hasEmail) {
      imports.push(
        'import { Input } from "@inglorious/ui/input"',
        'import { SignInForm } from "@inglorious/ui/sign-in-form"',
      )
    }
    if (hasPassword) {
      imports.push(
        'import { PasswordInput } from "@inglorious/ui/password-input"',
      )
    }
    if (hasOtherWays) {
      imports.push(
        'import { SignInOptions } from "@inglorious/ui/sign-in-options"',
      )
    }
    if (hasLinking && !isPage) {
      imports.push(
        'import { ConnectedAccounts } from "@inglorious/ui/connected-accounts"',
      )
    }
    if (app.hasPasskey && !isPage) {
      imports.push('import { PasskeyList } from "@inglorious/ui/passkey-list"')
    }
    imports.push(...logoImports(app))
  }
  const apiNames = ["authAdapter"]
  if (app.hasPasskey && app.mobile) apiNames.push("passkey")
  if (app.socialLogin) apiNames.push("socialLogin")
  imports.push(
    'import { html, nothing } from "@inglorious/web"',
    'import { createAuth } from "@inglorious/web/auth"',
    'import { repeat } from "@inglorious/web/directives/repeat"',
    namedImport(apiNames, importPath(app.layout.auth, "src/api/auth")),
  )
  if (app.i18n) {
    imports.push(
      'import { when } from "@inglorious/web/directives/when"',
      `import { LanguagePicker } from "${importPath(app.layout.auth, "src/common/language-picker")}"`,
      `import { t } from "${importPath(app.layout.auth, "src/i18n")}"`,
    )
  }
  if (ts) {
    imports.push(
      'import type { AppApi, AppAuthEntity } from "#types"',
      'import type { TemplateResult } from "@inglorious/web"',
    )
    const webAuthTypes = [
      ...((app.ui ? hasLinking : hasOtherWays) ? ["AuthMethod"] : []),
      ...(isPage ? ["AuthError"] : []),
      ...(app.hasPasskey && !app.ui && !isPage ? ["AuthPasskey"] : []),
    ]
    if (webAuthTypes.length) {
      imports.push(
        `import type { ${webAuthTypes.sort().join(", ")} } from "@inglorious/web/auth"`,
      )
    }
    if (hasLogos) {
      imports.push('import type { IconData } from "@inglorious/ui/icon"')
    }
    if (hasLogos) {
      imports.push(
        'import type { SignInProvider } from "@inglorious/ui/sign-in-options"',
      )
    }
  }

  const methods = app.authMethods.map((method) => `"${method}"`)
  const stepsType = ts
    ? `: Partial<
  Record<
    AppAuthEntity["step"],
    (entity: AppAuthEntity, api: AppApi) => TemplateResult
  >
>`
    : ""

  const errors = app.i18n
    ? ""
    : `
const ERRORS${ts ? ": Record<string, string>" : ""} = {
${Object.entries(english.errors)
  .map(([key, message]) => prop(key, JSON.stringify(message), "  "))
  .join("\n")}
}
`

  const errorOf = isPage
    ? "AuthAlert.render(entity.error)"
    : "errorMessage(entity)"
  const errorMessage = app.ui
    ? `  return Alert.render({
    severity: "error",
    description: ${describe},
  })`
    : returnHtml(
        "p",
        ['class="app-auth-error"', 'role="alert"'],
        `\${${describe}}`,
      )

  const resendAction = app.ui
    ? `  return Button.render({
    variant: "ghost",
    onClick: () => ${notify("codeResend")},
    children: ${value("resend")},
  })`
    : returnHtml(
        "button",
        ['type="button"', `@click=\${() => ${notify("codeResend")}}`],
        text("resend"),
      )

  const passkeyCall = app.hasPasskey
    ? "\n    ${passkeyAction(entity, api)}"
    : ""
  // Prettier keeps two expressions in a row on one line.
  const waysInCall = hasLinking
    ? `${app.hasPasskey ? " " : "\n    "}\${waysIn(entity, api)}`
    : ""
  const hasAccountRequests = (app.hasPasskey || hasLinking) && !isPage

  const account = app.ui
    ? `function account(${params}) {
  return Flex.render({
    element: "span",
    isInline: true,
    wrap: "wrap",
    align: "center",
    gap: "sm",
    children: [
      Button.render({
        variant: "ghost",
        size: "sm",
        onClick: () => ${notify("signOut")},
        children: ${value("signOut")},
      }),${app.hasPasskey ? "\n      passkeyAction(entity, api)," : ""}${hasLinking ? "\n      waysIn(entity, api)," : ""}
      Button.render({
        variant: "ghost",
        size: "sm",
        color: "error",
        onClick: () => ${notify("accountEraseAsk")},
        children: ${value("erase")},
      }),
      ConfirmDialog.render({
        isOpen: entity.isEraseAsked,
${prop("message", value("eraseConfirm"), "        ")}
        confirmLabel: ${value("eraseYes")},
        busyLabel: ${value("wait")},
        cancelLabel: ${value("cancel")},
        tone: "danger",
        isBusy: ${isBusy},
        onConfirm: () => ${notify("accountErase")},
        onCancel: () => ${notify("accountEraseCancel")},
        children: errorMessage(entity),
      }),${hasAccountRequests ? "\n      accountError(entity)," : ""}
    ],
  })
}`
    : `function account(${params}) {
  if (entity.isEraseAsked) {
    return html\`<span class="app-account" role="alertdialog">
      ${text("eraseConfirm")}
${element("      ", "button", [`?disabled=\${${isBusy}}`, `@click=\${() => ${notify("accountErase")}}`], `\${${isBusy} ? ${value("wait")} : ${value("eraseYes")}}`)}
${element("      ", "button", [`@click=\${() => ${notify("accountEraseCancel")}}`], text("cancel"))}
      \${errorMessage(entity)}
    </span>\`
  }
  return html\`<span class="app-account">
${element("    ", "button", [`@click=\${() => ${notify("signOut")}}`], text("signOut"))}${passkeyCall}${waysInCall}
${element("    ", "button", [`@click=\${() => ${notify("accountEraseAsk")}}`], text("erase"))}${hasAccountRequests ? "\n    ${errorMessage(entity)}" : ""}
  </span>\`
}`

  const submitEvent = ts ? "event: SubmitEvent" : "event"
  const formTarget = ts ? "event.target as HTMLFormElement" : "event.target"
  const handleType = ts ? ": (data: FormData) => void" : ""
  const entityOnly = ts ? "entity: AppAuthEntity" : "entity"
  const fieldHelper = `function field(data${ts ? ": FormData" : ""}, name${ts ? ": string" : ""}) {
  return String(data.get(name) ?? "")
}`
  const emailHelpers = app.ui
    ? fieldHelper
    : `function resendAction(${params}) {
  if (entity.isCodeResent) return html\`<p>${text("resent")}</p>\`
${resendAction}
}

// Reads the fields when the form is sent, rather than every keystroke.
function onSubmit(handle${handleType}) {
  return (${submitEvent}) => {
    event.preventDefault()
    handle(new FormData(${formTarget}))
  }
}

${fieldHelper}`

  return `${importBlock(imports)}
${errors}
export const Auth = {
${createAuthCall(app, methods)}

${
  isPage
    ? `  // The sign-in screen, which src/main shows instead of the app.
  render(${params}) {
    return screen(entity, api)
  },`
    : `  // Signed in, the account's actions, which the app bar shows; signed out,
  // the sign-in screen, which src/main shows instead of the app.
  render(${params}) {
    return entity.user ? account(entity, api) : screen(entity, api)
  },`
}
}
${
  isPage
    ? `
/** What went wrong, here and on the profile's pages. */
export const AuthAlert = {
  render(error${ts ? "?: AuthError | null" : ""}) {
    if (!error) return nothing
${indent(errorMessage, METHOD_INDENT)}
  },
}
${
  app.hasPhoto
    ? `
export function errorText(error${ts ? ": AuthError" : ""}) {
  return ${errorWords}
}
`
    : ""
}${hasLogos ? `\nexport ${providerLogos(app)}\n` : ""}`
    : ""
}
const steps${stepsType} = {
${stepNames.map((name) => `  ${name}: ${name}Step,`).join("\n")}
}

// Keyed, so each step has fields of its own: reused, the code's would show the
// password just typed.
function screen(${params}) {
  return html\`<section class="app-auth">
    \${repeat(
      [entity.step],
      (step) => step,
      (step) => steps[step]?.(entity, api),
    )}
    \${${errorOf}}
    <div id="captcha"></div>${app.i18n ? LANGUAGE_AT_SIGN_IN : ""}
  </section>\`
}

${(app.ui ? uiSteps : steps).join("\n\n")}

${[
  !isPage &&
    `${account}

function errorMessage(${entityOnly}) {
  if (!entity.error) return nothing
${errorMessage}
}`,
  hasOtherWays && otherWaysSource(app),
  app.hasPasskey && !isPage && passkeySources(app),
  hasLinking && !isPage && waysInSource(app),
  app.ui && hasAccountRequests && accountErrorSource(app),
  hasPassword && usernameHintSource(ts),
  hasEmail && emailHelpers,
]
  .filter(Boolean)
  .join("\n\n")}
`
}

function usernameHintSource(ts) {
  return `// Tells password managers whose password it is: the email is on another step.
function usernameHint(entity${ts ? ": AppAuthEntity" : ""}) {
  return html\`<input
    class="app-hidden"
    type="email"
    name="username"
    autocomplete="username"
    .value=\${entity.email}
    readonly
    tabindex="-1"
    aria-hidden="true"
  />\`
}`
}

function createAuthCall(app, methods) {
  const methodsLine = `    methods: [${methods.join(", ")}],`
  const methodsOption =
    methodsLine.length <= LINE_WIDTH
      ? `methods: [${methods.join(", ")}]`
      : `methods: [\n${methods.map((method) => `      ${method},`).join("\n")}\n    ]`
  const options = [
    "adapter: authAdapter",
    methodsOption,
    ...(app.socialLogin ? ["socialLogin"] : []),
    ...(app.hasPasskey && app.mobile ? ["passkey"] : []),
  ]
  const oneLine = `  ...createAuth({ ${options.join(", ")} }),`
  if (oneLine.length <= LINE_WIDTH) return oneLine
  return `  ...createAuth({
${options.map((option) => `    ${option},`).join("\n")}
  }),`
}

const PASSKEY_WAY = { event: "passkeySignIn" }

const PROVIDER_LOGOS = {
  google: "google-icon",
  apple: "apple",
  microsoft: "microsoft-icon",
  facebook: "facebook",
  linkedin: "linkedin-icon",
  github: "github-icon",
  discord: "discord-icon",
}

// The providers' logos in their colors, from Iconify's SVG Logos.
function logoImports(app) {
  return linkable(app).map(
    (provider) =>
      `import ${provider}Logo from "@iconify-icons/logos/${PROVIDER_LOGOS[provider]}"`,
  )
}

// The buttons beside the email: each a way in, if this device can use it.
function otherWaysSource(app) {
  return app.ui ? signInOptionsSource(app) : otherWaysHtmlSource(app)
}

function signInOptionsSource(app) {
  const ts = app.isTypeScript
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const label = (key) =>
    app.i18n ? `t("auth.${key}")` : JSON.stringify(AUTH_TEXTS.en[key])
  const hasEmail = ["password", "code"].some((method) =>
    app.authMethods.includes(method),
  )
  // Apple asks for its button black on a light page and white on a dark one.
  const providers = linkable(app).map((provider) => {
    const look =
      provider === "apple"
        ? `
      variant: "default",
      color: "contrast",`
        : ""
    return `    ${provider}: {
      id: "${provider}",
      label: ${label(provider)},
      icon: PROVIDER_LOGOS.${provider},${look}
    },`
  })
  const options = [
    ...(providers.length
      ? [
          "    providers: entity.methods.flatMap((method) => providers[method] ?? []),",
        ]
      : []),
    ...(app.i18n && hasEmail ? ['    dividerLabel: t("auth.or"),'] : []),
    ...(hasEmail ? [] : ["    hasDivider: false,"]),
    ...(app.hasPasskey && app.i18n
      ? ['    passkeyLabel: t("auth.passkey"),']
      : []),
    '    isDisabled: entity.status === "loading",',
    "    onProvider: (id) => api.notify(`#${entity.id}:providerSignIn`, id),",
    ...(app.hasPasskey
      ? [
          '    onPasskey: entity.methods.includes("passkey")',
          "      ? () => api.notify(`#${entity.id}:passkeySignIn`)",
          "      : undefined,",
        ]
      : []),
  ]
  const providersType = ts
    ? ": Partial<Record<AuthMethod, SignInProvider>>"
    : ""
  const providersSource = providers.length
    ? `  const providers${providersType} = {
${providers.join("\n")}
  }
`
    : ""
  return `// No Apple in the Android app, no passkeys without WebAuthn: entity.methods
// holds only the ways this device can use.
function otherWays(${params}) {
${providersSource}  return SignInOptions.render({
${options.join("\n")}
  })
}`
}

function otherWaysHtmlSource(app) {
  const ts = app.isTypeScript
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const label = (key) =>
    app.i18n ? `t("auth.${key}")` : JSON.stringify(AUTH_TEXTS.en[key])
  const methods = [
    ...app.providers,
    ...app.redirectProviders,
    ...(app.hasPasskey ? ["passkey"] : []),
  ]
  const ways = methods.map((method) => {
    const { event, payload } =
      method === "passkey"
        ? PASSKEY_WAY
        : { event: "providerSignIn", payload: JSON.stringify(method) }
    const args = [`\`#\${entity.id}:${event}\``, ...(payload ? [payload] : [])]
    return `    {
      method: "${method}",
      label: ${label(method)},
      onClick: () => api.notify(${args.join(", ")}),
    },`
  })
  const type = ts
    ? ": { method: AuthMethod; label: string; onClick: () => void }[]"
    : ""
  const render = `    .map(
      (way) =>
        html\`<button
          type="button"
          ?disabled=\${entity.status === "loading"}
          @click=\${way.onClick}
        >
          \${way.label}
        </button>\`,
    )`
  return `// No Apple in the Android app, no passkeys without WebAuthn: entity.methods
// holds only the ways this device can use.
function otherWays(${params}) {
  const ways${type} = [
${ways.join("\n")}
  ]
  return ways
    .filter((way) => entity.methods.includes(way.method))
${render}
}`
}

// The account's passkeys, each removable, and a button to add one from this
// device: a device holds one passkey per account.
export function passkeySources(app) {
  return app.ui ? passkeyListSource(app) : passkeyHtmlSource(app)
}

function passkeyListSource(app) {
  const ts = app.isTypeScript
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const label = (key) =>
    app.i18n ? `t("auth.${key}")` : JSON.stringify(AUTH_TEXTS.en[key])
  const texts = app.i18n
    ? [
        ...(app.routing ? ['    title: t("auth.passkeys"),'] : []),
        '    emptyText: t("auth.passkeysNone"),',
        '    defaultName: t("auth.passkeyName"),',
        '    formatCreated: (date) => t("auth.passkeyCreated", { date }),',
        '    removeLabel: t("auth.passkeyRemove"),',
        '    addLabel: t("auth.passkeyAdd"),',
        '    addedText: t("auth.passkeyAdded"),',
      ]
    : [
        ...(app.routing ? [`    title: ${label("passkeys")},`] : []),
        `    addedText: ${label("passkeyAdded")},`,
      ]
  return `function passkeyAction(${params}) {
  if (!entity.methods.includes("passkey")) return nothing
  return PasskeyList.render({
${texts.join("\n")}
    passkeys: entity.passkeys,
    isAdded: entity.isPasskeyAdded,
    isDisabled: entity.status === "loading",
    onAdd: () => api.notify(\`#\${entity.id}:passkeyAdd\`),
    onRemove: (id) => api.notify(\`#\${entity.id}:passkeyRemove\`, id),
  })
}`
}

function passkeyHtmlSource(app) {
  const ts = app.isTypeScript
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const text = (key) => (app.i18n ? `\${t("auth.${key}")}` : AUTH_TEXTS.en[key])
  const values = app.i18n
    ? `  const name = passkey.name ?? t("auth.passkeyName")
  const created = t("auth.passkeyCreated", {
    date: new Date(passkey.createdAt),
  })`
    : `  const name = passkey.name ?? ${JSON.stringify(AUTH_TEXTS.en.passkeyName)}
  const created = new Date(passkey.createdAt).toLocaleDateString()`
  const createdText = app.i18n
    ? "${created}"
    : AUTH_TEXTS.en.passkeyCreated.replace("{{date, datetime}}", "${created}")
  const passkeyType = ts ? ": AuthPasskey" : ""
  return `function passkeyAction(${params}) {
  if (!entity.methods.includes("passkey")) return nothing
  return html\`\${entity.passkeys.map((passkey) =>
    passkeyRow(entity, api, passkey),
  )}
  \${passkeyAdd(entity, api)}\`
}

function passkeyRow(${params}, passkey${passkeyType}) {
${values}
  return html\`<div class="app-auth-passkey">
    <span>\${name} · ${createdText}</span>
    <button
      ?disabled=\${entity.status === "loading"}
      @click=\${() => api.notify(\`#\${entity.id}:passkeyRemove\`, passkey.id)}
    >
      ${text("passkeyRemove")}
    </button>
  </div>\`
}

function passkeyAdd(${params}) {
${ifReturn("entity.isPasskeyAdded", `html\`<p>${text("passkeyAdded")}</p>\``)}
  return html\`<button
    ?disabled=\${entity.status === "loading"}
    @click=\${() => api.notify(\`#\${entity.id}:passkeyAdd\`)}
  >
    ${text("passkeyAdd")}
  </button>\`
}`
}

function accountErrorSource(app) {
  return `// Errors of erasing show in its dialog.
function accountError(${app.isTypeScript ? "entity: AppAuthEntity" : "entity"}) {
  return entity.isEraseAsked ? nothing : errorMessage(entity)
}`
}

export function linkable(app) {
  return [...app.providers, ...app.redirectProviders]
}

// Each provider this device offers, connected to the account or not: the last
// way in can't be disconnected.
export function waysInSource(app) {
  const ts = app.isTypeScript
  const params = ts ? "entity: AppAuthEntity, api: AppApi" : "entity, api"
  const providers = linkable(app)
  const names = providers
    .map((provider) => `  ${provider}: "${AUTH_METHODS[provider].title}",`)
    .join("\n")
  const label = (key) =>
    app.i18n
      ? `t("auth.${key}", { provider: name })`
      : `\`${AUTH_TEXTS.en[key].replace("{{provider}}", "${name}")}\``
  // Laid out for a `return` indented by `indent`.
  const button = (indent, key, event, payload, isDisabled) => {
    const inner = `${indent}  `
    const body = [
      `?disabled=\${${isDisabled}}`,
      `@click=\${() => api.notify(\`#\${entity.id}:${event}\`, ${payload})}`,
    ]
      .map((line) => `${inner}${line}`)
      .join("\n")
    return `html\`<button\n${body}\n${indent}>\n${inner}\${${label(key)}}\n${indent}</button>\``
  }
  return `const PROVIDER_NAMES${ts ? ": Record<string, string>" : ""} = {
${names}
}

${app.ui ? connectedAccountsSource(app, params) : htmlWaysInSource(app, params, button)}`
}

function htmlWaysInSource(app, params, button) {
  const ts = app.isTypeScript
  return `function waysIn(${params}) {
  const providers = Object.keys(PROVIDER_NAMES).filter((provider) =>
    entity.methods.includes(provider),
  )
  if (!providers.length) return nothing
  return html\`<div class="app-auth-ways-in">
    \${providers.map((provider) => wayIn(entity, api, provider))}
  </div>\`
}

function wayIn(${params}, provider${ts ? ": string" : ""}) {
  const name = PROVIDER_NAMES[provider]
  const identity = entity.identities.find((way) => way.provider === provider)
  const isBusy = entity.status === "loading"
  if (!identity) {
    return ${button("    ", "link", "identityLink", "provider", "isBusy")}
  }
  const isLastWayIn = entity.identities.every((way) => way === identity)
  return ${button("  ", "unlink", "identityUnlink", "identity.id", "isBusy || isLastWayIn")}
}`
}

function providerLogos(app) {
  const logos = linkable(app)
    .map((provider) => `  ${provider}: ${provider}Logo,`)
    .join("\n")
  return `const PROVIDER_LOGOS${app.isTypeScript ? ": Record<string, IconData>" : ""} = {
${logos}
}`
}

// On while the account signs in with the provider; the last way in stays on.
function connectedAccountsSource(app, params) {
  const ts = app.isTypeScript
  const entityOnly = ts ? "entity: AppAuthEntity" : "entity"
  const providerParam = ts ? "provider: string" : "provider"
  return `${app.hasProfile ? "" : `${providerLogos(app)}\n\n`}function waysIn(${params}) {
  const providers = Object.keys(PROVIDER_NAMES).filter((provider) =>
    entity.methods.includes(provider),
  )
  if (!providers.length) return nothing
  return ConnectedAccounts.render({
    accounts: providers.map((provider) => wayIn(entity, provider)),
    isDisabled: entity.status === "loading",
    onConnect: (provider) => api.notify(\`#\${entity.id}:identityLink\`, provider),
    onDisconnect: (provider) => {
      const identity = identityOf(entity, provider)
      if (identity) api.notify(\`#\${entity.id}:identityUnlink\`, identity.id)
    },
  })
}

function wayIn(${entityOnly}, ${providerParam}) {
  const identity = identityOf(entity, provider)
  return {
    id: provider,
    label: PROVIDER_NAMES[provider],
    icon: PROVIDER_LOGOS[provider],
    detail: identity?.email,
    isConnected: Boolean(identity),
    isDisabled:
      Boolean(identity) && entity.identities.every((way) => way === identity),
  }
}

function identityOf(${entityOnly}, ${providerParam}) {
  return entity.identities.find((way) => way.provider === provider)
}`
}

function profileReadme({ ui, push }) {
  return `### The profile

\`/profile\` shows who is signed in, with their name${ui ? " and photo" : ""} and the way to edit ${ui ? "them" : "it"}, and leads to their preferences and ways to sign in, when the app has any. \`supabase/migrations\` makes the \`profiles\` table behind it, whose rows only their owner reads and edits${ui ? ", and the public `avatars` bucket, where photos have names nobody can guess. A photo is cropped and shrunk on the device, which also drops where it was taken" : ""}. Add what else your app knows about people there. \`supabase start\` applies the migrations locally, \`supabase db push\` to the linked project.

${
  ui && push
    ? `In their preferences people choose which pushes reach them. To add a kind, add its id to \`NOTIFICATION_KINDS\` in \`src/common/notification-kinds\`, with its label there or, in an app with translations, under \`preferences.kinds\` in every locale. Then give the id as the \`kind\` of its rows in \`notifications\`: the database needs no migration, and sends nothing to who turned that kind off.

`
    : ""
}`
}

function providersReadme({ mobile, ui, routing, authMethods }) {
  const sections = []
  const providers = [...ID_TOKEN_PROVIDERS, ...REDIRECT_PROVIDERS].filter(
    (method) => authMethods.includes(method),
  )
  if (providers.length) {
    sections.push(`### Providers

A provider's button shows once the provider is on in Supabase, and for Google and Apple once their client ID is in \`.env.local\`: the app reads Supabase Auth's settings when it starts. Turning a provider off hides its button, with no new deploy. Locally, each one starts off: copy \`supabase/.env.example\` to \`supabase/.env\`, fill in its keys, set \`enabled = true\` under its \`[auth.external.*]\` in \`supabase/config.toml\` and restart Supabase. For the hosted project, turn it on under Authentication → Sign In / Providers.${mobile ? " The native app is built with every provider chosen here, so each can be turned on later without a store release." : ""}`)
  }
  if (authMethods.includes("google")) {
    sections.push(`### Google

The button signs in with \`@capgo/capacitor-social-login\`${mobile ? ", in the browser and the native app" : ""}, and hands Google's ID token to Supabase. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), under APIs & Services → Credentials, create OAuth client IDs:

- **Web application**: add \`http://localhost:5173\` and the site's address to both the authorized JavaScript origins and the redirect URIs. Its client ID is \`VITE_GOOGLE_WEB_CLIENT_ID\`.${
      mobile
        ? `
- **iOS**, with the app's bundle ID: its client ID is \`VITE_GOOGLE_IOS_CLIENT_ID\`. Add its iOS URL scheme, \`com.googleusercontent.apps.…\`, to \`native.urlSchemes\` in \`package.json\`, so Google can come back to the app.
- **Android**, with the app's id and the SHA-1 fingerprint of each key that signs it: the debug key, the upload key and Google Play's app signing key.`
        : ""
    }

In Supabase, turn on Google under Authentication → Sign In / Providers, with ${mobile ? "the web and iOS client IDs, separated by a comma" : "the web client ID"}. Locally, \`supabase/config.toml\` reads them from \`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID\` in \`supabase/.env\`; \`SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET\` can stay empty, since an ID token needs no secret.`)
  }
  if (authMethods.includes("apple")) {
    sections.push(`### Apple

The button signs in with Apple${mobile ? " on iOS and in the browser; the Android app doesn't show it" : ""}. In the [Apple Developer account](https://developer.apple.com/account/resources/identifiers/list), under Identifiers:

${
  mobile
    ? `- Turn on Sign in with Apple for the app's App ID. \`native.ios.entitlements\` in \`package.json\` already asks for it.
`
    : ""
}- Create a Services ID for the web, with Sign in with Apple configured for the site's domain and its address as the return URL. Apple accepts no \`localhost\`: try it on the deployed site. The Services ID is \`VITE_APPLE_SERVICES_ID\`.

In Supabase, turn on Apple under Authentication → Sign In / Providers, with ${mobile ? "the Services ID and the app's bundle ID, separated by a comma, as client IDs" : "the Services ID as client ID"}. Locally, \`supabase/config.toml\` reads them from \`SUPABASE_AUTH_EXTERNAL_APPLE_CLIENT_ID\` in \`supabase/.env\`; \`SUPABASE_AUTH_EXTERNAL_APPLE_SECRET\` can stay empty, since an ID token needs no secret. ${ui ? "The button is black on a light theme and white on a dark one, with Apple's logo, as Apple's guidelines ask; they also ask" : "Apple's guidelines ask for its own look on the button (its logo, black or white), and"} for its tokens to be revoked when an account is deleted.${
      mobile &&
      ["google", ...REDIRECT_PROVIDERS].some((method) =>
        authMethods.includes(method),
      )
        ? " The App Store asks an app that signs in with another company's account to offer Sign in with Apple too (rule 4.8)."
        : ""
    }

After each Apple sign-in, the \`apple-token\` Edge Function trades Apple's authorization code for a refresh token and keeps it in \`apple_tokens\`, which only the Edge Functions read, and \`erase-account\` revokes those tokens before it deletes the account. Disconnecting Apple from the account revokes them too. Both sign their calls to Apple with a Sign in with Apple key: create one under Keys in the Apple Developer account, with Sign in with Apple configured for the app's App ID, and download its \`.p8\` file, which Apple gives only once. Put the team's ID as \`APPLE_TEAM_ID\`, the key's ID as \`APPLE_KEY_ID\` and the file's contents, on one line with \`\\n\` between its lines, as \`APPLE_PRIVATE_KEY\` in \`supabase/functions/.env\`, copied from the \`.env.example\` beside it, and set them on the hosted project with \`supabase secrets set --env-file supabase/functions/.env\`. Without the key, signing in still works, but no token is kept and erasing an account revokes nothing.`)
  }
  const redirects = REDIRECT_PROVIDERS.filter((method) =>
    authMethods.includes(method),
  )
  if (redirects.length) sections.push(redirectReadme(mobile, redirects))
  if (
    ["google", "apple", ...redirects].some((method) =>
      authMethods.includes(method),
    )
  ) {
    sections.push(`### Ways to sign in

Once signed in, people connect the other providers to their account, ${routing ? "on the page of that name in their profile" : "beside **Sign out**"}${ui ? ", with a switch for each" : ""}, and then sign in with any of them; they disconnect one as long as another way in is left. Supabase links accounts only with manual linking on: \`supabase/config.toml\` turns it on locally, and for the hosted project it is **Allow manual linking** under Authentication → Sign In / Providers. A provider account that already signs in to another account here can't be connected.`)
  }
  if (authMethods.includes("passkey")) {
    sections.push(`### Passkeys

Once signed in, people add a passkey with **Add a passkey**, ${routing ? "under **Ways to sign in** in their profile" : "beside **Sign out**"}, which also lists the account's passkeys, each with **Remove**; from then on, **Sign in with a passkey** on the first screen signs them in with Face ID, a fingerprint or the device's PIN. Passkeys need a secure page: locally, open the app on \`localhost\`, not at the computer's network address. \`supabase/config.toml\` lists the ports it may be on, 5173 to 5182: Supabase takes no wildcards there.

For the hosted project, turn on passkeys in Supabase's Auth settings, with the site's domain as relying party ID and its address as origin.${
      mobile
        ? `

The native app shares the site's passkeys through \`@capgo/capacitor-passkey\`:

1. Set \`plugins.CapacitorPasskey.origin\` in \`capacitor.config.ts\` to the site's address, such as \`https://app.example.com\`.
2. Set \`native.ios.teamId\` and \`native.android.sha256\` in \`package.json\`. \`pnpm mobile:sync\` writes \`public/.well-known/apple-app-site-association\` and \`assetlinks.json\`, which let the app use the domain's passkeys, and the plugin adds the domain to the native projects.
3. Deploy the site, so the domain serves both files.
4. Android signs passkeys with the app's own origin, one for each signing key. \`npx inglorious-capacitor passkey-origins\` prints the site's origin and an \`android:apk-key-hash:\` one for each key in \`native.android.sha256\`: add them all to the origins in Supabase.`
        : ""
    }`)
  }
  return sections.map((section) => `\n\n${section}`).join("")
}

const REDIRECT_SETUP = {
  microsoft: `- **Microsoft**: in the [Azure portal](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade), under App registrations, register an app for accounts in any organizational directory and personal Microsoft accounts, with the callback URL as a Web redirect URI. Under Certificates & secrets, add a client secret. In Supabase, it is the Azure provider: the application (client) ID and the secret's value.`,
  facebook: `- **Facebook**: in [Meta for Developers](https://developers.facebook.com/apps), create an app that authenticates people with Facebook Login, and add the callback URL to its valid OAuth redirect URIs. In Supabase, give the Facebook provider the app ID and secret. Until the app is live, only its developers and testers can sign in.`,
  linkedin: `- **LinkedIn**: in [LinkedIn Developers](https://www.linkedin.com/developers/apps), create an app, which needs a company page, add the Sign In with LinkedIn using OpenID Connect product, and the callback URL to its authorized redirect URLs. In Supabase, it is the LinkedIn (OIDC) provider: the client ID and secret.`,
  github: `- **GitHub**: under Settings → Developer settings → OAuth Apps in [GitHub](https://github.com/settings/developers), register an app with the callback URL as its authorization callback URL, and generate a client secret. An OAuth app takes one callback URL: register a second one for the local stack. In Supabase, give the GitHub provider the client ID and secret.`,
  discord: `- **Discord**: in the [Discord Developer Portal](https://discord.com/developers/applications), create an application and add the callback URL to its OAuth2 redirects. In Supabase, give the Discord provider the client ID and secret.`,
}

function redirectReadme(mobile, methods) {
  const names = methods.map((method) => AUTH_METHODS[method].title)
  const last = names.pop()
  const list = names.length ? `${names.join(", ")} and ${last}` : last
  const env = methods
    .map((method) => SUPABASE_PROVIDERS[method].toUpperCase())
    .map(
      (name) =>
        `\`SUPABASE_AUTH_EXTERNAL_${name}_CLIENT_ID\` and \`SUPABASE_AUTH_EXTERNAL_${name}_SECRET\``,
    )
    .join(", ")
  return `### ${list}

Their buttons leave for the provider's page, which comes back to the app signed in through Supabase: ${mobile ? "in the browser the page itself goes, and in the native app the system browser opens and comes back to the app's own URL scheme, its id, which `native.urlSchemes` in `package.json` registers" : "the page itself goes and comes back"}. The app needs no keys of its own: each provider's app gives Supabase a client ID and a secret, and lists Supabase's callback URL, \`https://<project ref>.supabase.co/auth/v1/callback\`, and \`http://127.0.0.1:54321/auth/v1/callback\` for the local stack.

${methods.map((method) => REDIRECT_SETUP[method]).join("\n")}

Under Authentication → URL Configuration, add the site's address with \`/**\`, such as \`https://app.example.com/**\`${mobile ? ", and the app's, `<app id>://**`," : ","} to the redirect URLs: \`supabase/config.toml\` lists them for the local stack. Locally, it reads the providers' keys from ${env} in \`supabase/.env\`.`
}

function authSection({ mobile, ui, routing, push, authMethods }) {
  const hasEmail = authMethods.some((method) => EMAIL_METHODS.includes(method))
  const intro = hasEmail
    ? "asks for the email, then a password, a new account or a code sent by email"
    : "offers the ways in"
  return `## Sign-in

People sign in with Supabase Auth: \`src/app/auth\` ${intro}. Until someone is signed in, \`src/main\` shows that screen instead of the app.${hasEmail ? " Codes, rather than links, work in the native app too, since nobody has to open anything." : ""}

\`supabase/config.toml\` turns on email confirmation and sends the emails in \`supabase/templates\`, which carry the codes. With the [Supabase CLI](https://supabase.com/docs/guides/cli) and Docker installed, \`supabase start\` runs it locally: the emails arrive in Mailpit, which \`supabase status\` lists. Copy \`.env.example\` to \`.env.local\` and fill in \`VITE_SUPABASE_URL\` and \`VITE_SUPABASE_ANON_KEY\` from \`supabase status\`.

For the hosted project, link it, send it the three templates and their subjects with \`pnpm emails:push\`, which leaves its other settings alone, and deploy the function that erases accounts:

\`\`\`sh
supabase link --project-ref <your project ref>
pnpm emails:push
supabase functions deploy erase-account
\`\`\`

To stop bots from creating accounts, turn on CAPTCHA protection with Cloudflare Turnstile under Authentication → Attack Protection, and set \`VITE_TURNSTILE_SITE_KEY\`.

${routing ? profileReadme({ ui, push }) : ""}### Deleting an account

Apple and Google require apps that create accounts to delete them from inside the app. **Delete account**, ${routing ? "on the profile page" : "in the app bar"}, calls the \`erase-account\` Edge Function, which deletes the user with \`eraseUser\` from \`@inglorious/supabase/edge\`. Tables whose rows belong to a user should reference \`auth.users\` with \`on delete cascade\`, and files under a folder named after the user's id go too, in the buckets listed in \`USER_BUCKETS\`.${providersReadme({ mobile, ui, routing, authMethods })}${
    mobile
      ? `

### Where the session is kept

In the native app, \`src/api/supabase\` keeps the session's tokens in the Keychain (iOS) or Keystore (Android) with \`createSecureStorage\` from \`@inglorious/web/device/storage\`, through \`@capgo/capacitor-native-biometric\`: the OS can clear a WebView's localStorage, which would sign people out. In a browser it uses localStorage.

### Before the stores

- **App Store**: under App Privacy, declare the email address (for the account) and anything else the app collects, linked to the user.
- **Google Play**: fill in the Data safety form the same way, and give the web address where people can ask for their account to be deleted, as Google requires one outside the app too.`
      : ""
  }`
}
