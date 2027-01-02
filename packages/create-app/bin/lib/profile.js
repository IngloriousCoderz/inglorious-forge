import { linkable, passkeySources, waysInSource } from "./auth.js"
import { AUTH_TEXTS } from "./auth-texts.js"
import { importBlock } from "./imports.js"
import { PROFILE_TEXTS } from "./profile-texts.js"
import {
  choice,
  element,
  fill,
  importPath,
  indent,
  LINE_WIDTH,
  namedImport,
  prop,
  renderCall,
} from "./source.js"

/**
 * The pages of the signed-in account, in an app with routing: the profile, and
 * from there the preferences and the ways to sign in, when there are any. They
 * are lit-html in every syntax, like the sign-in screen.
 *
 * @returns {Record<string, string>} Sources by file path.
 */
export function profileFiles(app) {
  const { layout: at } = app
  return {
    [`src/api/profile.${app.ext}`]: apiSource(app),
    [`${at.profile}/index.${app.ext}`]: profileSource(app),
    ...(app.hasPreferences && {
      [`${at.preferences}/index.${app.ext}`]: preferencesSource(app),
    }),
    ...(app.hasPushKinds && {
      [`src/common/notification-kinds.${app.ext}`]: kindsSource(app),
    }),
    ...(app.hasWaysIn && {
      [`${at.waysIn}/index.${app.ext}`]: waysInPageSource(app),
    }),
  }
}

/** The texts of the pages an app has, by language. */
export function profileCatalogue(app, language) {
  const { profile, photo, preferences } = PROFILE_TEXTS[language]
  const { title, analytics, notifications, kinds, push } = preferences
  return {
    profile,
    ...(app.ui && { photo }),
    ...(app.hasPreferences && {
      preferences: {
        title,
        ...(app.analytics && { analytics }),
        ...(app.hasPushKinds && { notifications, kinds }),
        ...(app.push && { push }),
      },
    }),
  }
}

function apiSource(app) {
  const ts = app.isTypeScript
  const columns = [
    "name",
    ...(app.ui ? ["avatar_path"] : []),
    ...(app.hasPushKinds ? ["muted_push"] : []),
  ].join(", ")
  const names = app.ui ? "sessionUser, userFiles" : "sessionUser"
  const avatars = app.ui
    ? `
export const avatars = userFiles(supabase, "avatars")
`
    : ""
  const avatarPath = app.ui
    ? "\n    avatarPath: data?.avatar_path ?? null,"
    : ""
  const mutedPush = app.hasPushKinds
    ? "\n    mutedPush: data?.muted_push ?? [],"
    : ""
  const saveMuted = app.hasPushKinds
    ? `
/** Saves the kinds of push that are off, "all" for every one. */
export async function saveMutedPush(kinds${ts ? ": string[]" : ""}) {
  await save({ muted_push: kinds })
}
`
    : ""
  const photo = app.ui
    ? `
/** Saves the person's photo, or none, and resolves to its path. */
export async function savePhoto(photo${ts ? ": Blob | null" : ""}) {
  const path = photo && (await avatars.upload(photo))
  try {
    await save({ avatar_path: path })
  } catch (error) {
    if (path) await avatars.remove(path).catch(() => {})
    throw error
  }
  return path
}
`
    : ""
  return `${importBlock([
    `import { ${names} } from "@inglorious/supabase"`,
    'import { supabase } from "./supabase"',
    ...(ts
      ? [
          'import type { User } from "@supabase/supabase-js"',
          'import type { ProfileData } from "#types"',
        ]
      : []),
  ])}
${avatars}
/** The signed-in person's profile, empty until they save something. */
export async function loadProfile(user${ts ? ": User): Promise<ProfileData>" : ")"} {
  const { data, error } = await supabase
    .from("profiles")
    .select("${columns}")
    .eq("id", user.id)
    .maybeSingle()
  if (error) throw error
  return {
    // Until they choose one, the name a provider gave.
    name: data?.name ?? user.user_metadata.full_name ?? "",${avatarPath}${mutedPush}
  }
}

export async function saveName(name${ts ? ": string" : ""}) {
  await save({ name: name || null })
  return name
}
${photo}${saveMuted}
async function save(changes${ts ? ": Record<string, unknown>" : ""}) {
  const user = await signedInUser()
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...changes })
  if (error) throw error
}

async function signedInUser() {
  const user = await sessionUser(supabase)
  if (!user) throw new Error("Not signed in")
  return user
}
`
}

function profileSource(app) {
  const ts = app.isTypeScript
  const { params, notify, text, value, always } = helpers(app)
  const at = app.layout.profile

  const imports = [
    `import { handleRequest } from "@inglorious/store/async"`,
    ...(app.hasPushKinds
      ? ['import { optimistic } from "@inglorious/store/optimistic"']
      : []),
    `import { html${app.ui ? ", nothing" : ""} } from "@inglorious/web"`,
    `import { when } from "@inglorious/web/directives/when"`,
    `import { authAdapter } from "@/api/auth"`,
    namedImport(
      app.ui
        ? [
            "avatars",
            "loadProfile",
            ...(app.hasPushKinds ? ["saveMutedPush"] : []),
            "saveName",
            "savePhoto",
          ]
        : ["loadProfile", "saveName"],
      "@/api/profile",
    ),
    `import { AuthAlert${app.ui ? ", errorText" : ""} } from "${importPath(at, app.layout.auth)}"`,
  ]
  if (app.ui) {
    imports.push(
      'import { Avatar } from "@inglorious/ui/avatar"',
      'import { Button } from "@inglorious/ui/button"',
      'import { ConfirmDialog } from "@inglorious/ui/confirm-dialog"',
      'import { Container } from "@inglorious/ui/container"',
      'import { CropDialog, handleCrop } from "@inglorious/ui/crop-dialog"',
      'import { Flex } from "@inglorious/ui/flex"',
      'import { Input } from "@inglorious/ui/input"',
      'import { Typography } from "@inglorious/ui/typography"',
    )
  }
  if (app.i18n) imports.push('import { t } from "@/i18n"')
  if (app.hasWaysIn) {
    imports.push(
      `import { hasWaysIn } from "${importPath(at, app.layout.waysIn)}"`,
    )
  }
  if (ts) {
    const types = [
      "AppApi",
      ...(app.ui ? ["AppAuthEntity"] : []),
      "ProfileEntity",
      "ProfileType",
    ]
    imports.push(`import type { ${types.join(", ")} } from "#types"`)
    if (app.ui) {
      imports.push('import type { ButtonProps } from "@inglorious/ui/button"')
    }
  }

  const reset = app.ui
    ? `function reset(entity${ts ? ": ProfileEntity" : ""}) {
  entity.name = ""
  entity.avatarPath = null${app.hasPushKinds ? "\n  entity.mutedPush = []" : ""}
  entity.isEditing = false
}`
    : `function reset(entity${ts ? ": ProfileEntity" : ""}) {
  entity.name = ""
  entity.isEditing = false
}`

  const clear = app.ui
    ? `  clear(entity, _, api) {
    reset(entity)
    ${notify("photoCancel")}
  },`
    : `  clear(entity) {
    reset(entity)
  },`

  const photoHandlers = app.ui
    ? `

  ...handleCrop(
    "photo",
    {
      cropperId: CROPPER,
      crop: { aspectRatio: 1, maxWidth: PHOTO_SIZE, maxHeight: PHOTO_SIZE },
      run: savePhoto,
      success: photoChange,
    },
    { toError },
  ),

  ...handleRequest(
    "photoRemove",
    { run: savePhoto, success: photoChange },
    { status: "photoStatus", error: "photoError", toError },
  ),`
    : ""

  const mutedHandlers = app.hasPushKinds
    ? `

  mutedChange(entity, { kind, isOn }, api) {
    const others = entity.mutedPush.filter((muted) => muted !== kind)
    ${notify("mutedSave", "isOn ? others : [...others, kind]")}
  },

  // The choice shows at once, and goes back should saving it fail.
  ...optimistic(
    handleRequest(
      "mutedSave",
      { run: saveMutedPush },
      {
        status: "mutedStatus",
        error: "mutedError",
        toError,
        isLatestOnly: false,
      },
    ),
    (${ts ? "_: ProfileEntity, mutedPush: string[]" : "_, mutedPush"}) => ({ mutedPush }),
  ),`
    : ""

  const title = `<h1>${text("auth.profile")}</h1>`
  const email = `<p>\${auth.user?.email}</p>`
  const page = app.ui
    ? accountPage([
        ...(app.tabs ? [] : [heading(value("auth.profile"))]),
        indent(
          `
        Flex.render({
          direction: "column",
          align: "center",
          gap: "sm",
          className: "app-person",
          children: [
            Avatar.render({
              name: entity.name || auth.user?.email,
              src: avatars.url(entity.avatarPath)${ts ? " ?? undefined" : ""},
              alt: "",
              size: "2xl",
              onRemove: () => ${notify("photoRemove", "null")},
              removeLabel: ${value("photo.remove")},
              isRemoveDisabled: entity.photoStatus === "loading",
            }),
            photoButton(entity, api),
            entity.photoUrl ? nothing : AuthAlert.render(entity.photoError),
            when(entity.name, () =>
              Typography.render({ variant: "h2", children: entity.name }),
            ),
            Typography.render({ children: auth.user?.email }),
          ],
        })`,
          CHILD_INDENT,
        ),
        "AuthAlert.render(entity.loadError)",
        "entity.isEditing ? editForm(entity, api) : actions(entity, api)",
        "photoDialog(entity, api)",
      ])
    : `    return html\`<section class="app-profile">${app.tabs ? "" : `\n      ${title}`}
      <div class="app-person">
        \${when(entity.name, () => html\`<h2>\${entity.name}</h2>\`)}
        ${email}
      </div>
      \${AuthAlert.render(entity.loadError)}
      \${entity.isEditing ? editForm(entity, api) : actions(entity, api)}
    </section>\``

  return `${importBlock(imports)}

${app.ui ? 'const CROPPER = "photoCropper"\n' : ""}const NAME_LENGTH = 100
${app.ui ? "const PHOTO_SIZE = 512\n" : ""}
const toError = (error${ts ? ": unknown" : ""}) => authAdapter.errorCode(error)

/**
 * Who is signed in, beyond their email, and the page that shows it. src/main
 * sends \`load\` at sign-in and \`clear\` at sign-out.
 */
export const Profile${ts ? ": ProfileType" : ""} = {
  create(entity) {
    reset(entity)
  },

${clear}

  routeChange(entity) {
    entity.isEditing = false
  },

  editStart(entity) {
    entity.isEditing = true
    entity.saveError = null
  },

  editCancel(entity) {
    entity.isEditing = false
  },

  ...handleRequest(
    "load",
    {
      run: loadProfile,
      success(entity${ts ? ": ProfileEntity" : ""}, profile) {
        Object.assign(entity, profile)
      },
    },
    { status: "loadStatus", error: "loadError", toError },
  ),

  ...handleRequest(
    "save",
    {
      run: saveName,
      success(entity${ts ? ": ProfileEntity" : ""}, name) {
        entity.name = name
        entity.isEditing = false
      },
    },
    { status: "saveStatus", error: "saveError", toError },
  ),${photoHandlers}${mutedHandlers}

  render(entity, api) {
    const auth = api.getEntity("auth")${always}
${page}
  },
}

${reset}

${[
  app.ui && photoSource(app, { params, notify, value }),
  app.ui
    ? uiActionsSource(app, { params, value, always })
    : plainActionsSource(app, { params, text, value, always }),
  app.ui && eraseDialogSource(app, { value }),
  editFormSource(app, { params, text, value, notify }),
]
  .filter(Boolean)
  .join("\n\n")}
`
}

function photoSource(app, { params, notify, value }) {
  const ts = app.isTypeScript
  const loading = 'entity.photoStatus === "loading"'
  return `// The old file goes too: nothing points to it any more.
function photoChange(entity${ts ? ": ProfileEntity" : ""}, path${ts ? ": string | null" : ""}) {
  const previous = entity.avatarPath
  entity.avatarPath = path
  if (previous) avatars.remove(previous).catch(() => {})
}

function photoButton(${params}) {
  return Button.render({
    variant: "outline",
    size: "sm",
    isDisabled: ${loading},
    accept: "image/*",
    onFileSelect: ([file]) => ${notify("photoSelect", "file")},
${choice("children", "entity.avatarPath", value("photo.change"), value("photo.add"), "    ")}
  })
}

function photoDialog(${params}) {
  return CropDialog.render(
    {
      cropperId: CROPPER,
      isOpen: Boolean(entity.photoUrl),
      isSaving: ${loading},
${prop("title", value("photo.crop"), "      ")}
${prop("description", value("photo.cropHint"), "      ")}
      applyLabel: ${value("profile.save")},
      savingLabel: ${value("profile.saving")},
      cancelLabel: ${value("auth.cancel")},
      closeLabel: ${value("photo.close")},
${prop("loadErrorText", value("photo.unreadable"), "      ")}
      error: entity.photoError && errorText(entity.photoError),
      onCancel: () => ${notify("photoCancel")},
      onApply: (rect) => ${notify("photoSave", "rect")},
    },
    api,
  )
}`
}

// The pages that open from the profile, as [condition, label, address].
function subPages(app) {
  return [
    ...(app.hasPreferences
      ? [[null, "preferences.title", "/preferences"]]
      : []),
    ...(app.hasWaysIn ? [["hasWaysIn(auth)", "auth.waysIn", "/ways-in"]] : []),
  ]
}

function uiActionsSource(app, { params, value, always }) {
  const ts = app.isTypeScript
  const pages = subPages(app).map(([condition, key, href]) => {
    const link = `action(${value(key)}, { href: "${href}" })`
    if (!condition) return `\n      ${link},`
    const oneLine = `      when(${condition}, () => ${link}),`
    return oneLine.length <= LINE_WIDTH
      ? `\n${oneLine}`
      : `\n      when(${condition}, () =>\n        ${link},\n      ),`
  })
  return `function actions(${params}) {
  const auth = api.getEntity("auth")${always}
  return Flex.render({
    direction: "column",
    gap: "sm",
    children: [
      action(${value("profile.edit")}, {
        onClick: () => api.notify(\`#\${entity.id}:editStart\`),
      }),${pages.join("")}
      action(${value("auth.signOut")}, {
        variant: "ghost",
        color: "secondary",
        onClick: () => api.notify("#auth:signOut"),
      }),
      action(${value("auth.erase")}, {
        variant: "ghost",
        color: "error",
        onClick: () => api.notify("#auth:accountEraseAsk"),
      }),
      eraseDialog(auth, api),
      auth.isEraseAsked ? nothing : AuthAlert.render(auth.error),
    ],
  })
}

function action(children${ts ? ": string" : ""}, props${ts ? ": ButtonProps" : ""}) {
  return Button.render({
    variant: "outline",
    isFullWidth: true,
    children,
    ...props,
  })
}`
}

function eraseDialogSource(app, { value }) {
  const params = app.isTypeScript
    ? "auth: AppAuthEntity, api: AppApi"
    : "auth, api"
  return `function eraseDialog(${params}) {
  return ConfirmDialog.render({
    isOpen: auth.isEraseAsked,
${prop("message", value("auth.eraseConfirm"), "    ")}
    confirmLabel: ${value("auth.eraseYes")},
    busyLabel: ${value("auth.wait")},
    cancelLabel: ${value("auth.cancel")},
    tone: "danger",
    isBusy: auth.status === "loading",
    onConfirm: () => api.notify("#auth:accountErase"),
    onCancel: () => api.notify("#auth:accountEraseCancel"),
    children: AuthAlert.render(auth.error),
  })
}`
}

function plainActionsSource(app, { params, text, value, always }) {
  const button = (indent, event, key, attributes = [], content = text(key)) =>
    element(
      indent,
      "button",
      [...attributes, `@click=\${() => api.notify(${event})}`],
      content,
    )
  const pages = subPages(app).map(([condition, key, href]) => {
    const link = `<a href="${href}">${text(key)}</a>`
    if (!condition) return `\n    ${link}`
    const oneLine = `    \${when(${condition}, () => html\`${link}\`)}`
    return oneLine.length <= LINE_WIDTH
      ? `\n${oneLine}`
      : `\n    \${when(\n      ${condition},\n      () => html\`${link}\`,\n    )}`
  })
  const busy = '?disabled=${auth.status === "loading"}'
  return `function actions(${params}) {
  const auth = api.getEntity("auth")${always}
  if (auth.isEraseAsked) {
    return html\`<div class="app-stack" role="alertdialog">
      <p>${text("auth.eraseConfirm")}</p>
${button("      ", '"#auth:accountErase"', "auth.eraseYes", [busy], `\${auth.status === "loading" ? ${value("auth.wait")} : ${value("auth.eraseYes")}}`)}
${button("      ", '"#auth:accountEraseCancel"', "auth.cancel")}
      \${AuthAlert.render(auth.error)}
    </div>\`
  }
  return html\`<div class="app-stack">
${button("    ", "`#${entity.id}:editStart`", "profile.edit")}${pages.join("")}
${button("    ", '"#auth:signOut"', "auth.signOut")}
${button("    ", '"#auth:accountEraseAsk"', "auth.erase")}
    \${AuthAlert.render(auth.error)}
  </div>\`
}`
}

function editFormSource(app, { params, text, value, notify }) {
  const ts = app.isTypeScript
  const event = ts ? "(event: SubmitEvent)" : "(event)"
  const target = ts ? "event.target as HTMLFormElement" : "event.target"
  const busy = 'entity.saveStatus === "loading"'
  const fields = app.ui
    ? `    \${Flex.render({
      direction: "column",
      gap: "md",
      children: [
        Input.render({
          name: "name",
          label: ${value("profile.name")},
          value: entity.name,
          autocomplete: "name",
          maxlength: NAME_LENGTH,
          isRequired: true,
          isFullWidth: true,
        }),
        AuthAlert.render(entity.saveError),
        Button.render({
          buttonType: "submit",
          color: "primary",
          isFullWidth: true,
          isDisabled: ${busy},
${choice("children", busy, value("profile.saving"), value("profile.save"), "          ")}
        }),
        Button.render({
          variant: "ghost",
          isFullWidth: true,
          onClick: () => ${notify("editCancel")},
          children: ${value("auth.cancel")},
        }),
      ],
    })}`
    : `    <label>
      ${text("profile.name")}
      <input
        name="name"
        autocomplete="name"
        maxlength=\${NAME_LENGTH}
        required
        .value=\${entity.name}
      />
    </label>
    \${AuthAlert.render(entity.saveError)}
${element("    ", "button", [`?disabled=\${${busy}}`], `\${${busy} ? ${value("profile.saving")} : ${value("profile.save")}}`)}
${element("    ", "button", ['type="button"', `@click=\${() => ${notify("editCancel")}}`], text("auth.cancel"))}`
  return `function editForm(${params}) {
  return html\`<form${app.ui ? "" : '\n    class="app-stack"'}
    @submit=\${${event} => {
      event.preventDefault()
      const data = new FormData(${target})
      ${notify("save", 'String(data.get("name")).trim()')}
    }}
  >
${fields}
  </form>\`
}`
}

// The list a new kind is added to, with its label unless that is translated.
function kindsSource(app) {
  const ids = Object.keys(PROFILE_TEXTS.en.preferences.kinds)
  const kinds = ids.map((id) => {
    if (app.i18n) return JSON.stringify(id)
    const label = PROFILE_TEXTS.en.preferences.kinds[id]
    return `{ id: ${JSON.stringify(id)}, label: ${JSON.stringify(label)} }`
  })
  return `/**
 * The kinds of push one can turn off on the preferences page. A new kind goes
 * here${app.i18n ? ", its label under `preferences.kinds` in every locale" : ""}.
 * Its id is the \`kind\` of its rows in \`notifications\`.
 */
export const NOTIFICATION_KINDS = [${kinds.join(", ")}]
`
}

function preferencesSource(app) {
  const ts = app.isTypeScript
  const { value, text, always } = helpers(app)
  const imports = app.ui ? [] : ['import { html } from "@inglorious/web"']
  if (app.i18n) {
    imports.push(
      'import { LanguagePicker } from "@/common/language-picker"',
      'import { t } from "@/i18n"',
    )
  }
  if (app.push) {
    imports.push('import { when } from "@inglorious/web/directives/when"')
  }
  if (app.ui) {
    imports.push(...PAGE_IMPORTS)
    if (app.push) {
      imports.push('import { Button } from "@inglorious/ui/button"')
    }
    if (app.hasPushKinds) {
      imports.push(
        'import { NotificationPreferences } from "@inglorious/ui/notification-preferences"',
        'import { NOTIFICATION_KINDS } from "@/common/notification-kinds"',
        `import { AuthAlert } from "${importPath(app.layout.preferences, app.layout.auth)}"`,
      )
    }
    if (app.analytics) {
      imports.push('import { Switch } from "@inglorious/ui/switch"')
    }
  }
  if (ts) {
    const types = ["AppApi", ...(app.push ? ["PreferencesType"] : [])]
    imports.push(`import type { ${types.join(", ")} } from "#types"`)
  }

  const calls = [
    ...(app.i18n ? ["LanguagePicker.render(api)"] : []),
    ...(app.analytics ? ["usageStatistics(api)"] : []),
    ...(app.hasPushKinds ? ["notifications(api)"] : []),
    ...(app.push ? ["pushNotifications(api)"] : []),
  ]
  const api = ts ? "api: AppApi" : "api"
  const isGranted = `api.getEntity("analytics")${always}.consent === "granted"`

  const analytics = app.ui
    ? `function usageStatistics(${api}) {
  return Switch.render({
    label: ${value("preferences.analytics")},
    labelPlacement: "start",
    isFullWidth: true,
    isChecked: ${isGranted},
    onChange: (isOn) => api.notify("#analytics:analyticsConsent", isOn),
  })
}`
    : `function usageStatistics(${api}) {
  const isOn = ${isGranted}
  return html\`<label class="app-check">
    <input
      type="checkbox"
      .checked=\${isOn}
      @change=\${() => api.notify("#analytics:analyticsConsent", !isOn)}
    />
    ${text("preferences.analytics")}
  </label>\`
}`

  const channel = `{ id: "push", label: ${value("preferences.notifications.channel")} }`
  const channels = app.i18n
    ? `[
          ${channel},
        ]`
    : `[${channel}]`
  const groups = app.i18n
    ? `[
          {
            id: "kinds",
            kinds: NOTIFICATION_KINDS.map((id) => ({
              id,
              label: t(\`preferences.kinds.\${id}\`),
            })),
          },
        ]`
    : '[{ id: "kinds", kinds: NOTIFICATION_KINDS }]'
  const notifications = `// Which pushes arrive. Should the app send emails too, they are another channel.
function notifications(${api}) {
  const profile = api.getEntity("profile")${always}
  return Flex.render({
    direction: "column",
    gap: "sm",
    children: [
      NotificationPreferences.render({
        title: ${value("preferences.notifications.title")},
        channels: ${channels},
        groups: ${groups},
        muted: { push: profile.mutedPush },
        allLabel: ${value("preferences.notifications.all")},
        kindsLabel: ${value("preferences.notifications.kind")},
        // Until the choices are here, changing one would lose the others.
        isDisabled: profile.loadStatus !== "success",
        onChange: (change) => api.notify("#profile:mutedChange", change),
      }),
      AuthAlert.render(profile.mutedError),
    ],
  })
}`

  const states = PROFILE_TEXTS.en.preferences.push
  const device = app.i18n
    ? ""
    : `const DEVICE = {
${["granted", "denied", "prompt", "unsupported"].map((key) => prop(key, JSON.stringify(states[key]), "  ")).join("\n")}
}

`
  const ask = app.ui
    ? `      when(permission === "prompt", () =>
        Button.render({
          variant: "outline",
          size: "sm",
          onClick: () => api.notify("#pushPrompt:pushAsk"),
          children: ${value("preferences.push.ask")},
        }),
      ),`
    : `    \${when(
      permission === "prompt",
      () =>
        html\`<button @click=\${() => api.notify("#pushPrompt:pushAsk")}>
          ${text("preferences.push.ask")}
        </button>\`,
    )}`
  const state = `<p>\${${app.i18n ? "t(`preferences.push.${permission}`)" : "DEVICE[permission]"}}</p>`
  const pushBlock = app.ui
    ? `  return Flex.render({
    direction: "column",
    gap: "sm",
    children: [
      Typography.render({
        children: ${app.i18n ? "t(`preferences.push.${permission}`)" : "DEVICE[permission]"},
      }),
${ask}
    ],
  })`
    : `  return html\`<div class="app-stack">
    ${state}
${ask}
  </div>\``
  const push = `// Whether pushes reach this device, and the way to let them.
function pushNotifications(${api}) {
  const { permission } = api.getEntity("pushPrompt")${always}
  if (!permission) return ""
${pushBlock}`

  const routeChange = app.push
    ? `
  // The permission may have changed in the system's settings.
  routeChange(entity, { route }, api) {
    if (route === entity.id) api.notify("#pushPrompt:pushCheck")
  },
`
    : ""
  const renderParams = app.push || !ts ? "_, api" : "_: unknown, api: AppApi"

  return `${importBlock(imports)}

${app.push ? device : ""}/** How the app treats this person: each change saves itself. */
export const Preferences${ts && app.push ? ": PreferencesType" : ""} = {${routeChange}
  render(${renderParams}) {
${subPage(app, text, "preferences.title", calls)}
  },
}
${[
  app.analytics && analytics,
  app.hasPushKinds && notifications,
  app.push && `${push}\n}`,
]
  .filter(Boolean)
  .map((source) => `\n${source}\n`)
  .join("")}`
}

function waysInPageSource(app) {
  const ts = app.isTypeScript
  const { text, always } = helpers(app)
  const at = app.layout.waysIn
  const providers = linkable(app)
  const hasLinking = Boolean(providers.length)
  const hasLogos = app.ui && hasLinking
  const ways = [...providers, ...(app.hasPasskey ? ["passkey"] : [])]

  const imports = [
    `import { ${app.ui ? "" : "html, "}nothing } from "@inglorious/web"`,
    `import { AuthAlert${hasLogos ? ", PROVIDER_LOGOS" : ""} } from "${importPath(at, app.layout.auth)}"`,
  ]
  if (app.i18n) imports.push('import { t } from "@/i18n"')
  if (app.ui && hasLinking) {
    imports.push(
      'import { ConnectedAccounts } from "@inglorious/ui/connected-accounts"',
    )
  }
  if (app.ui && app.hasPasskey) {
    imports.push('import { PasskeyList } from "@inglorious/ui/passkey-list"')
  }
  if (ts) {
    imports.push('import type { AppApi, AppAuthEntity } from "#types"')
    if (app.hasPasskey && !app.ui) {
      imports.push('import type { AuthPasskey } from "@inglorious/web/auth"')
    }
  }
  if (app.ui) imports.push(...PAGE_IMPORTS)
  const calls = [
    "AuthAlert.render(auth.error)",
    ...(hasLinking ? ["waysIn(auth, api)"] : []),
    ...(app.hasPasskey ? ["passkeyAction(auth, api)"] : []),
  ]
  const list = ways.map((way) => `"${way}"`)
  const oneLine = `const WAYS_IN = [${list.join(", ")}]`

  return `${importBlock(imports)}

${oneLine.length <= LINE_WIDTH ? oneLine : `const WAYS_IN = [\n${list.map((way) => `  ${way},`).join("\n")}\n]`}

/** The ways into the account beyond its email, which the Auth entity holds. */
export const WaysIn = {
  render(${ts ? "_: unknown, api: AppApi" : "_, api"}) {
    const auth = api.getEntity("auth")${always}
${subPage(app, text, "auth.waysIn", calls)}
  },
}

/** Whether this device offers any: the list depends on it and on Supabase. */
export function hasWaysIn(auth${ts ? ": AppAuthEntity" : ""}) {
  return WAYS_IN.some((way) => auth.methods.includes(way))
}

${[hasLinking && waysInSource(app), app.hasPasskey && passkeySources(app)]
  .filter(Boolean)
  .join("\n\n")}
`
}

// What a page that opens from the profile returns: the way back, a title, parts.
function subPage(app, text, titleKey, calls) {
  if (!app.ui) {
    return `    return html\`<section class="app-profile">
      <a class="app-back" href="/profile">${text("auth.profile")}</a>
      <h1>${text(titleKey)}</h1>
${fill(calls, "      ")}
    </section>\``
  }
  const { value } = helpers(app)
  const back = `Link.render({
            href: "/profile",
            color: "inherit",
            underline: "always",
            className: "app-back",
            children: ${value("auth.profile")},
          })`
  return accountPage([back, heading(value(titleKey)), ...calls])
}

// How much further in an account page's parts are than its own code.
const CHILD_INDENT = 2

const PAGE_IMPORTS = [
  'import { Container } from "@inglorious/ui/container"',
  'import { Flex } from "@inglorious/ui/flex"',
  'import { Link } from "@inglorious/ui/link"',
  'import { Typography } from "@inglorious/ui/typography"',
]

const heading = (children) =>
  renderCall(
    "Typography",
    ['variant: "h1"', `children: ${children}`],
    "          ",
  )

// The column of an account's page, with Inglorious UI.
function accountPage(children) {
  return `    return Container.render({
      element: "section",
      maxWidth: "30rem",
      padding: "none",
      children: Flex.render({
        direction: "column",
        gap: "md",
        children: [
${children.map((child) => `          ${child.trim()},`).join("\n")}
        ],
      }),
    })`
}

function helpers(app) {
  const english = (key) =>
    key.split(".").reduce((texts, part) => texts?.[part], {
      ...PROFILE_TEXTS.en,
      auth: AUTH_TEXTS.en,
    })
  return {
    always: app.isTypeScript ? "!" : "",
    params: app.isTypeScript
      ? "entity: ProfileEntity, api: AppApi"
      : "entity, api",
    notify: (event, payload) =>
      `api.notify(\`#\${entity.id}:${event}\`${payload ? `, ${payload}` : ""})`,
    /** A text as an expression, and as the content of a template. */
    value: (key) => (app.i18n ? `t("${key}")` : JSON.stringify(english(key))),
    text: (key) => (app.i18n ? `\${t("${key}")}` : english(key)),
  }
}
