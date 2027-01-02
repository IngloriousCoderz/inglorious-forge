import { LANGUAGES } from "./features.js"
import { importBlock } from "./imports.js"
import { shellLabel } from "./shell.js"
import { importPath, renderCall, uiColumn } from "./source.js"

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
    if (app.hasBarNav) {
      imports.push('import { Flex } from "@inglorious/ui/flex"')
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
  if (app.ui) {
    imports.push(
      'import { Flex } from "@inglorious/ui/flex"',
      'import { Typography } from "@inglorious/ui/typography"',
    )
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
  const value = (key, fallback) =>
    app.i18n ? `t("${key}")` : JSON.stringify(fallback)
  const annotation = app.isTypeScript ? ": HomeType" : ""
  const title = ["home.title", "Welcome"]
  const hint = ["home.hint", "Click a greeting to shout it."]

  const page = app.ui
    ? uiColumn([
        heading(value(...title)),
        `Typography.render({
          children: html\`
            \${api.render("message1")}, \${api.render("message2")},
            \${api.render("message3")}!
          \`,
        })`,
        paragraph(value(...hint)),
        ...(showcase.length ? [showcaseIcons(showcase)] : []),
      ])
    : `html\`
      <h1>${text(...title)}</h1>
      <p>
        \${api.render("message1")}, \${api.render("message2")},
        \${api.render("message3")}!
      </p>
      <p>${text(...hint)}</p>
    \``

  return `${importBlock(imports)}

export const Home${annotation} = {
  render(entity, api) {
    return ${page}
  },
}
`
}

// Inglorious UI's texts, in a page's column.
const PAGE_INDENT = "        "

const heading = (children) =>
  renderCall(
    "Typography",
    ['variant: "h1"', `children: ${children}`],
    PAGE_INDENT,
  )

const paragraph = (children) =>
  renderCall("Typography", [`children: ${children}`], PAGE_INDENT)

const showcaseIcons = (showcase) => `Flex.render({
          gap: "sm",
          children: [
${showcase
  .map(
    ({ name, label }) =>
      `            ${renderCall("Icon", [`icon: ${name}`, 'size: "lg"', `label: "${label}"`], "            ")},`,
  )
  .join("\n")}
          ],
        })`

export function aboutSource(app) {
  const imports = app.ui
    ? [
        'import { Typography } from "@inglorious/ui/typography"',
        ...(app.tabs ? [] : ['import { Flex } from "@inglorious/ui/flex"']),
      ]
    : ['import { html } from "@inglorious/web"']
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.about, "src/i18n")}"`,
    )
  const text = (key, fallback) => (app.i18n ? `\${t("${key}")}` : fallback)
  const value = (key, fallback) =>
    app.i18n ? `t("${key}")` : JSON.stringify(fallback)
  const title = ["about.title", "About"]
  const body = ["about.body", "A page of its own, at its own address."]
  // With tabs, the app bar has the page's title.
  const template =
    app.tabs && app.ui
      ? renderCall(
          "Typography",
          [`children: ${value(...body)}`],
          "    ",
          "return ",
        )
      : app.ui
        ? uiColumn([heading(value(...title)), paragraph(value(...body))])
        : `html\`
      <h1>${text(...title)}</h1>
      <p>${text(...body)}</p>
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
  const imports = app.ui
    ? [
        'import { Flex } from "@inglorious/ui/flex"',
        'import { Link } from "@inglorious/ui/link"',
        'import { Typography } from "@inglorious/ui/typography"',
      ]
    : ['import { html } from "@inglorious/web"']
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.notFound, "src/i18n")}"`,
    )
  const text = (key) =>
    app.i18n ? `\${t("notFound.${key}")}` : LANGUAGES.en.texts.notFound[key]
  const value = (key) =>
    app.i18n
      ? `t("notFound.${key}")`
      : JSON.stringify(LANGUAGES.en.texts.notFound[key])
  const page = app.ui
    ? uiColumn([
        heading(value("title")),
        paragraph(value("body")),
        renderCall(
          "Link",
          ['href: "/"', `children: ${value("home")}`],
          PAGE_INDENT,
        ),
      ])
    : `html\`
      <h1>${text("title")}</h1>
      <p>${text("body")}</p>
      <p><a href="/">${text("home")}</a></p>
    \``

  return `${importBlock(imports)}

export const NotFound = {
  render() {
    return ${page}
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
  const children = isAccountAlone
    ? `[${nav}]`
    : `[
              ${nav.join(",\n              ")},
            ]`
  const trailing = nav.length
    ? `
          trailing: Flex.render({
            element: "nav",
            align: "center",
            gap: "md",
            children: ${children},
          }),`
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
