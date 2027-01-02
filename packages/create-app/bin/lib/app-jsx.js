import { renderLocals, selectChange, tabLocals } from "./app-lit.js"
import { LANGUAGES } from "./features.js"
import { importBlock } from "./imports.js"
import { shellLabel } from "./shell.js"
import { importPath } from "./source.js"

export const extension = (app) => (app.isTypeScript ? "tsx" : "jsx")

const EXPECT_ERROR =
  "@ts-expect-error - Inglorious components are objects, not functions"

export function appSource(app, { pages, navIcons }) {
  const imports = []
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

  const signature = app.isTypeScript
    ? "render(props: Record<string, unknown> | null, api: AppApi)"
    : "render(props, api)"
  const content = app.routing
    ? "api.render(router.route)"
    : 'api.render("home")'

  const shell = app.ui
    ? uiShell(app, { pages, content })
    : plainShell(app, { pages, content })

  return `${imports.length ? `${importBlock(imports)}\n\n` : ""}export const App = {
  ${signature} {
${renderLocals(app)}${app.tabs ? tabLocals(app, { label: (key, text) => labelValue(app, { key, text }), pages }) : ""}    return (
      <>
${shell}
      </>
    )
  },
}
`
}

export function homeSource(app, { showcase }) {
  const imports = [
    `import { Message } from "${importPath(app.layout.home, app.layout.message)}"`,
  ]
  for (const icon of showcase) {
    imports.push(`import ${icon.name} from "${icon.from}"`)
  }
  if (showcase.length) {
    imports.push('import { Icon } from "@inglorious/ui/icon"')
  }
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.home, "src/i18n")}"`,
    )

  const text = (key, fallback) => (app.i18n ? `{t("${key}")}` : fallback)
  const icons = showcase.length
    ? `
        <p className="app-icons">
${showcase
  .map(
    (icon) =>
      `${expectError(app, "          ")}          <Icon icon={${icon.name}} size="lg" label="${icon.label}" />`,
  )
  .join("\n")}
        </p>`
    : ""

  return `${importBlock(imports)}

export const Home = {
  render() {
    return (
      <>
        <h1>${text("home.title", "Welcome")}</h1>
        <p>
${expectError(app, "          ")}          <Message entityId="message1" />, <Message entityId="message2" />,{" "}
${expectError(app, "          ")}          <Message entityId="message3" />!
        </p>
        <p>${text("home.hint", "Click a greeting to shout it.")}</p>${icons}
      </>
    )
  },
}
`
}

export function aboutSource(app) {
  const head = app.i18n
    ? `import { t } from "${importPath(app.layout.about, "src/i18n")}"\n\n`
    : ""
  const text = (key, fallback) => (app.i18n ? `{t("${key}")}` : fallback)

  return `${head}export const About = {
  render() {
    return (
      <>
${
  app.tabs
    ? ""
    : `        <h1>${text("about.title", "About")}</h1>
`
}        <p>${text("about.body", "A page of its own, at its own address.")}</p>
      </>
    )
  },
}
`
}

export function notFoundSource(app) {
  const head = app.i18n
    ? `import { t } from "${importPath(app.layout.notFound, "src/i18n")}"\n\n`
    : ""
  const text = (key) =>
    app.i18n ? `{t("notFound.${key}")}` : LANGUAGES.en.texts.notFound[key]

  return `${head}export const NotFound = {
  render() {
    return (
      <>
        <h1>${text("title")}</h1>
        <p>${text("body")}</p>
        <p>
          <a href="/">${text("home")}</a>
        </p>
      </>
    )
  },
}
`
}

export function messageSource(app) {
  const imports = []
  if (app.isTypeScript) {
    imports.push('import type { MessageType } from "#types"')
  }
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.message, "src/i18n")}"`,
    )
  const greeting = app.i18n ? '{t("message.hello", { who })}' : "Hello {who}"
  const annotation = app.isTypeScript ? ": MessageType" : ""

  const span = app.i18n
    ? `      <span onClick={() => api.notify(\`#\${entity.id}:click\`)}>
        ${greeting}
      </span>`
    : `      <span onClick={() => api.notify(\`#\${entity.id}:click\`)}>${greeting}</span>`

  const head = imports.length ? `${importBlock(imports)}\n\n` : ""

  return `${head}export const Message${annotation} = {
  click(entity) {
    entity.isUpperCase = !entity.isUpperCase
  },

  render(entity, api) {
    const who = entity.isUpperCase ? entity.who.toUpperCase() : entity.who
    return (
${span}
    )
  },
}
`
}

function expectError(app, indent, isChild = true) {
  if (!app.isTypeScript) return ""
  const comment = isChild ? `{/* ${EXPECT_ERROR} */}` : `// ${EXPECT_ERROR}`
  return `${indent}${comment}\n`
}

function typed(app, name, type) {
  return app.isTypeScript ? `${name}: ${type}` : name
}

function labelText(app, page) {
  return app.i18n ? `{t("${page.key}")}` : page.text
}

function labelValue(app, page) {
  return app.i18n ? `t("${page.key}")` : `"${page.text}"`
}

function uiShell(app, { pages, content }) {
  const nav = []
  if (app.links) {
    nav.push(
      ...pages.map(
        (page) =>
          `${expectError(app, "                ")}                <Link href="${page.path}">${labelText(app, page)}</Link>`,
      ),
    )
  }
  if (app.isLanguageInBar) {
    nav.push(`${expectError(app, "                ")}                <Select
                  value={i18n.locale}
                  options={i18n.languages}
                  size="sm"
                  ariaLabel={t("language")}
                  onChange={(${typed(app, "locale", "string")}) =>
                    api.notify("#i18n:localeChange", locale)
                  }
                />`)
  }
  if (app.auth && !app.routing) nav.push('                {api.render("auth")}')

  const barProps = app.tabs
    ? `            isElevated={false}
            leading={MenuButton.render(api)}
            title={Title.render({
              appName: "${app.appName}",
              page: tabs.find((tab) => tab.path === router.path)?.label,
              isHome: router.path === "/",
            })}`
    : `            title="${app.appName}"`

  const appBar = nav.length
    ? `${expectError(app, "          ")}          <AppBar
${barProps}
            trailing={
              <nav className="app-nav">
${nav.join("\n")}
              </nav>
            }
          />`
    : app.tabs
      ? `${expectError(app, "          ")}          <AppBar
${barProps}
          />`
      : `${expectError(app, "          ")}          <AppBar title="${app.appName}" />`

  const bar = `        <header${app.mobile ? ' className="pt-safe"' : ""}>
${appBar}
        </header>`
  const page = `        <main>
${expectError(app, "          ")}          <Container maxWidth="md">{${content}}</Container>
        </main>`

  if (!app.tabs) return `${bar}\n${page}`

  const icon = (indent) =>
    pages.some((page) => page.icon)
      ? `
${expectError(app, indent, false)}${indent}icon: <Icon icon={tab.icon} size="lg" />,`
      : ""

  const label = (key) => {
    const value = shellLabel(app, key)
    return app.i18n ? `{${value}}` : value
  }

  return `${expectError(app, "        ")}        <Drawer
          isOpen={shell.isDrawerOpen}
          isHidden={shell.isDrawerHidden}
          isCollapsed={shell.isDrawerCollapsed}
          title="${app.appName}"
          className="app-drawer pt-safe"
          closeLabel=${label("close")}
          collapseLabel=${label("collapse")}
          expandLabel=${label("expand")}
          onClose={() => api.notify("#shell:drawerClose")}
          onCollapseToggle={() => api.notify("#shell:drawerCollapseToggle")}
        >
${expectError(app, "          ")}          <List
            isInset
            padding="sm"
            items={tabs.map((tab) => ({
              id: tab.path,
              primary: tab.label,${icon("              ")}
              isSelected: tab.path === router.path,
              onClick: () => openPage(tab.path, api),
            }))}
          />
        </Drawer>
${bar}
${page}
        <footer className="pb-safe">
${expectError(app, "          ")}          <BottomNavigation
            value={router.path}
            actions={tabs.map((tab) => ({
              value: tab.path,
              label: tab.label,${icon("              ")}
            }))}
            onChange={(${typed(app, "path", "string")}) => openPage(path, api)}
          />
        </footer>`
}

function plainShell(app, { pages, content }) {
  const nav = app.routing
    ? pages.map(
        (page) =>
          `            <a href="${page.path}">${labelText(app, page)}</a>`,
      )
    : []
  if (app.isLanguageInBar) {
    nav.push(`            <select
              aria-label={t("language")}
              onChange={${selectChange(app, "              ")}
              }
            >
              {i18n.languages${app.isTypeScript ? "?." : "."}map((language) => (
                <option
                  key={language.value}
                  value={language.value}
                  selected={language.value === i18n.locale}
                >
                  {language.label}
                </option>
              ))}
            </select>`)
  }
  if (app.auth && !app.routing) nav.push('            {api.render("auth")}')
  const [onlyItem, ...otherItems] = nav
  const navBlock =
    onlyItem && !otherItems.length && app.auth && !app.routing
      ? `
          <nav className="app-nav">{api.render("auth")}</nav>`
      : nav.length
        ? `
          <nav className="app-nav">
${nav.join("\n")}
          </nav>`
        : ""

  return `        <header>
          <strong>${app.appName}</strong>${navBlock}
        </header>
        <main>{${content}}</main>`
}
