import { LANGUAGES } from "./features.js"
import { importBlock } from "./imports.js"
import { shellLabel } from "./shell.js"
import { importPath } from "./source.js"

export const extension = (app) => (app.isTypeScript ? "ts" : "js")

export function appSource(app, { pages, navIcons }) {
  const imports = ['import { html } from "@inglorious/web"']
  if (navIcons) {
    for (const icon of Object.values(navIcons)) {
      imports.push(`import ${icon.name} from "${icon.from}"`)
    }
    imports.push('import { Icon } from "@inglorious/ui/icon"')
  }
  if (app.ui) {
    imports.push(
      'import { AppBar } from "@inglorious/ui/app-bar"',
      'import { Container } from "@inglorious/ui/container"',
    )
    if (app.tabs) {
      imports.push(
        `import { MenuButton, openPage, Title } from "${importPath(app.layout.app, app.layout.shell)}"`,
        'import { BottomNavigation } from "@inglorious/ui/bottom-navigation"',
        'import { Drawer } from "@inglorious/ui/drawer"',
        'import { List } from "@inglorious/ui/list"',
      )
    }
    if (app.links) imports.push('import { Link } from "@inglorious/ui/link"')
    if (app.isLanguageInBar) {
      imports.push('import { Select } from "@inglorious/ui/select"')
    }
  }
  if (app.isTypeScript) imports.push('import type { AppApi } from "#types"')
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.app, "src/i18n")}"`,
    )

  const label = (key, text) => (app.i18n ? `t("${key}")` : `"${text}"`)
  const signature = app.isTypeScript
    ? "render(props: Record<string, unknown> | null, api: AppApi)"
    : "render(props, api)"

  const content = app.routing
    ? "api.render(router.route)"
    : 'api.render("home")'

  const template = app.ui
    ? uiShell(app, { label, pages, content })
    : plainShell(app, { label, pages, content })

  return `${importBlock(imports)}

export const App = {
  ${signature} {
${renderLocals(app)}${app.tabs ? tabLocals(app, { label, pages }) : ""}    return html\`
${template}
    \`
  },
}
`
}

export function renderLocals(app) {
  const always = app.isTypeScript ? "!" : ""
  const locals = []
  if (app.routing) {
    locals.push(`    const router = api.getEntity("router")${always}`)
  }
  if (app.isLanguageInBar) {
    locals.push(`    const i18n = api.getEntity("i18n")${always}`)
  }
  if (app.tabs) {
    locals.push(`    const shell = api.getEntity("shell")${always}`)
  }
  return locals.length ? `${locals.join("\n")}\n\n` : ""
}

export function selectChange(app, indent) {
  if (!app.isTypeScript) {
    return `(event) =>
${indent}  api.notify("#i18n:localeChange", event.target.value)`
  }
  return `(event: Event) =>
${indent}  api.notify(
${indent}    "#i18n:localeChange",
${indent}    (event.target as HTMLSelectElement).value,
${indent}  )`
}

export function homeSource(app, { showcase }) {
  const imports = ['import { html } from "@inglorious/web"']
  for (const icon of showcase) {
    imports.push(`import ${icon.name} from "${icon.from}"`)
  }
  if (showcase.length) {
    imports.push('import { Icon } from "@inglorious/ui/icon"')
  }
  if (app.isTypeScript) {
    imports.push('import type { HomeType } from "#types"')
  }
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.home, "src/i18n")}"`,
    )

  const text = (key, fallback) => (app.i18n ? `\${t("${key}")}` : fallback)
  const icons = showcase.length
    ? `
      <p class="app-icons">
${showcase
  .map(
    (icon) => `        \${Icon.render({
          icon: ${icon.name},
          size: "lg",
          label: "${icon.label}",
        })}`,
  )
  .join("\n")}
      </p>`
    : ""

  const annotation = app.isTypeScript ? ": HomeType" : ""

  return `${importBlock(imports)}

export const Home${annotation} = {
  render(entity, api) {
    return html\`
      <h1>${text("home.title", "Welcome")}</h1>
      <p>
        \${api.render("message1")}, \${api.render("message2")},
        \${api.render("message3")}!
      </p>
      <p>${text("home.hint", "Click a greeting to shout it.")}</p>${icons}
    \`
  },
}
`
}

export function aboutSource(app) {
  const imports = ['import { html } from "@inglorious/web"']
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.about, "src/i18n")}"`,
    )
  const text = (key, fallback) => (app.i18n ? `\${t("${key}")}` : fallback)
  const body = `<p>${text("about.body", "A page of its own, at its own address.")}</p>`
  // With tabs, the app bar has the page's title.
  const template = app.tabs
    ? `html\`${body}\``
    : `html\`
      <h1>${text("about.title", "About")}</h1>
      ${body}
    \``

  return `${importBlock(imports)}

export const About = {
  render() {
    return ${template}
  },
}
`
}

export function notFoundSource(app) {
  const imports = ['import { html } from "@inglorious/web"']
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.notFound, "src/i18n")}"`,
    )
  const text = (key) =>
    app.i18n ? `\${t("notFound.${key}")}` : LANGUAGES.en.texts.notFound[key]

  return `${importBlock(imports)}

export const NotFound = {
  render() {
    return html\`
      <h1>${text("title")}</h1>
      <p>${text("body")}</p>
      <p><a href="/">${text("home")}</a></p>
    \`
  },
}
`
}

export function messageSource(app) {
  const imports = ['import { html } from "@inglorious/web"']
  if (app.isTypeScript) {
    imports.push('import type { MessageType } from "#types"')
  }
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.message, "src/i18n")}"`,
    )
  const greeting = app.i18n ? '${t("message.hello", { who })}' : "Hello ${who}"
  const annotation = app.isTypeScript ? ": MessageType" : ""

  return `${importBlock(imports)}

export const Message${annotation} = {
  click(entity) {
    entity.isUpperCase = !entity.isUpperCase
  },

  render(entity, api) {
    const who = entity.isUpperCase ? entity.who.toUpperCase() : entity.who
    return html\`<span @click=\${() => api.notify(\`#\${entity.id}:click\`)}
      >${greeting}</span
    >\`
  },
}
`
}

function uiShell(app, { label, pages, content }) {
  const nav = []
  if (app.links) {
    nav.push(
      ...pages.map(
        (page) =>
          `Link.render({ href: "${page.path}", children: ${label(page.key, page.text)} })`,
      ),
    )
  }
  if (app.isLanguageInBar) {
    nav.push(`Select.render({
                value: i18n.locale,
                options: i18n.languages,
                size: "sm",
                ariaLabel: t("language"),
                onChange: (locale) => api.notify("#i18n:localeChange", locale),
              })`)
  }
  if (app.auth && !app.routing) nav.push('api.render("auth")')

  // Prettier keeps an account alone in the bar on one line.
  const isAccountAlone = app.auth && !app.routing && !app.isLanguageInBar
  const trailing = isAccountAlone
    ? `
          trailing: html\`<nav class="app-nav">\${[api.render("auth")]}</nav>\`,`
    : nav.length
      ? `
          trailing: html\`<nav class="app-nav">
            \${[
              ${nav.join(",\n              ")},
            ]}
          </nav>\`,`
      : ""

  const tabsBar = `          isElevated: false,
          leading: MenuButton.render(api),
          title: Title.render({
            appName: "${app.appName}",
            page: tabs.find((tab) => tab.path === router.path)?.label,
            isHome: router.path === "/",
          }),`
  const bar = `      <header${app.mobile ? ' class="pt-safe"' : ""}>
        \${AppBar.render({
${app.tabs ? tabsBar : `          title: "${app.appName}",`}${trailing}
        })}
      </header>`
  const page = `      <main>
        \${Container.render({ maxWidth: "md", children: ${content} })}
      </main>`

  if (!app.tabs) return `${bar}\n${page}`

  const icon = (indent) =>
    pages.some((page) => page.icon)
      ? `\n${indent}icon: Icon.render({ icon: tab.icon, size: "lg" }),`
      : ""

  return `      \${Drawer.render({
        isOpen: shell.isDrawerOpen,
        isHidden: shell.isDrawerHidden,
        isCollapsed: shell.isDrawerCollapsed,
        title: "${app.appName}",
        className: "app-drawer pt-safe",
        closeLabel: ${shellLabel(app, "close")},
        collapseLabel: ${shellLabel(app, "collapse")},
        expandLabel: ${shellLabel(app, "expand")},
        onClose: () => api.notify("#shell:drawerClose"),
        onCollapseToggle: () => api.notify("#shell:drawerCollapseToggle"),
        children: List.render({
          isInset: true,
          padding: "sm",
          items: tabs.map((tab) => ({
            id: tab.path,
            primary: tab.label,${icon("            ")}
            isSelected: tab.path === router.path,
            onClick: () => openPage(tab.path, api),
          })),
        }),
      })}
${bar}
${page}
      <footer class="pb-safe">
        \${BottomNavigation.render({
          value: router.path,
          actions: tabs.map((tab) => ({
            value: tab.path,
            label: tab.label,${icon("            ")}
            onClick: () => openPage(tab.path, api),
          })),
        })}
      </footer>`
}

export function tabLocals(app, { label, pages }) {
  const tabs = pages.map((page) => {
    const fields = [
      `path: "${page.path}"`,
      `label: ${label(page.key, page.text)}`,
    ]
    if (page.icon) fields.push(`icon: ${page.icon.name}`)
    return `      { ${fields.join(", ")} },`
  })
  return `    // The same pages twice: a tab bar on phones, a drawer on wider ones.
    const tabs = [
${tabs.join("\n")}
    ]

`
}

function plainShell(app, { label, pages, content }) {
  const nav = app.routing
    ? pages.map(
        (page) =>
          `          <a href="${page.path}">\${${label(page.key, page.text)}}</a>`,
      )
    : []
  if (app.isLanguageInBar) {
    nav.push(`          <select
            aria-label=\${t("language")}
            @change=\${${selectChange(app, "            ")}}
          >
            \${i18n.languages${app.isTypeScript ? "?." : "."}map(
              (language) =>
                html\`<option
                  value=\${language.value}
                  ?selected=\${language.value === i18n.locale}
                >
                  \${language.label}
                </option>\`,
            )}
          </select>`)
  }
  if (app.auth && !app.routing) nav.push('          ${api.render("auth")}')
  // Prettier keeps an account alone in the bar on one line.
  const isAccountAlone = app.auth && !app.routing && !app.isLanguageInBar
  const navBlock = isAccountAlone
    ? `
        <nav class="app-nav">\${api.render("auth")}</nav>`
    : nav.length
      ? `
        <nav class="app-nav">
${nav.join("\n")}
        </nav>`
      : ""

  return `      <header>
        <strong>${app.appName}</strong>${navBlock}
      </header>
      <main>\${${content}}</main>`
}
