import { LANGUAGES } from "./features.js"
import { importBlock } from "./imports.js"
import { shellLabel } from "./shell.js"
import { element, importPath, indent, LINE_WIDTH } from "./source.js"

export const extension = () => "vue"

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
    if (app.hasBarNav) {
      imports.push('import { Flex } from "@inglorious/ui/flex"')
    }
    if (app.links) imports.push('import { Link } from "@inglorious/ui/link"')
    if (app.isLanguageInBar) {
      imports.push('import { Select } from "@inglorious/ui/select"')
    }
  }
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.app, "src/i18n")}"`,
    )

  const locals = []
  if (app.routing) locals.push('const router = api.getEntity("router")')
  if (app.tabs) locals.push('const shell = api.getEntity("shell")')
  if (app.isLanguageInBar) locals.push('const i18n = api.getEntity("i18n")')

  const content = app.routing
    ? "api.render(router.route)"
    : 'api.render("home")'
  const label = (key, text) => (app.i18n ? `{{ t("${key}") }}` : text)
  const quotedLabel = (key, text) => (app.i18n ? `t('${key}')` : `'${text}'`)

  const template = app.ui
    ? uiShell(app, { label, quotedLabel, pages, content })
    : plainShell(app, { label, pages, content })

  return `${script(imports, locals)}<template>
${template}
</template>
`
}

export function homeSource(app, { showcase }) {
  const imports = [
    `import { Message } from "${importPath(app.layout.home, app.layout.message)}/index.vue"`,
  ]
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
  if (app.i18n)
    imports.push(
      `import { t } from "${importPath(app.layout.home, "src/i18n")}"`,
    )

  const text = (key, fallback) => (app.i18n ? `{{ t("${key}") }}` : fallback)
  const icons = showcase.length
    ? [
        `  <Flex gap="sm">
${showcase
  .map(
    (icon) =>
      `    <Icon :icon="${icon.name}" size="lg" label="${icon.label}" />`,
  )
  .join("\n")}
  </Flex>`,
      ]
    : []
  const paragraph = app.ui ? "Typography" : "p"

  return `${script(imports, [])}<template>
${column(app, [
  title(app, text("home.title", "Welcome")),
  `  <${paragraph}>
    <Message v-bind="message1" />, <Message v-bind="message2" />,
    <Message v-bind="message3" />!
  </${paragraph}>`,
  body(app, text("home.hint", "Click a greeting to shout it.")),
  ...icons,
])}
</template>
`
}

// A page's parts, in a column with Inglorious UI.
function column(app, parts) {
  const content = parts.join("\n")
  if (!app.ui) return content
  return `  <Flex direction="column" align="start" gap="md">
${indent(content, INNER)}
  </Flex>`
}

const INNER = 2
// In the column, two spaces further in.
const OUTER = "    "

const title = (app, text) =>
  app.ui
    ? element(OUTER, "Typography", ['variant="h1"'], text).replace(
        /^ {2}/gm,
        "",
      )
    : `  <h1>${text}</h1>`

const body = (app, text) =>
  app.ui
    ? element(OUTER, "Typography", [], text).replace(/^ {2}/gm, "")
    : `  <p>${text}</p>`

export function aboutSource(app) {
  const imports = app.ui
    ? [
        'import { Flex } from "@inglorious/ui/flex"',
        'import { Typography } from "@inglorious/ui/typography"',
      ]
    : []
  if (app.i18n) {
    imports.push(
      `import { t } from "${importPath(app.layout.about, "src/i18n")}"`,
    )
  }
  const text = (key, fallback) => (app.i18n ? `{{ t("${key}") }}` : fallback)
  return `${script(imports, [])}<template>
${column(app, [
  // With tabs, the app bar has the page's title.
  ...(app.tabs ? [] : [title(app, text("about.title", "About"))]),
  body(app, text("about.body", "A page of its own, at its own address.")),
])}
</template>
`
}

export function notFoundSource(app) {
  const imports = app.ui
    ? [
        'import { Flex } from "@inglorious/ui/flex"',
        'import { Link } from "@inglorious/ui/link"',
        'import { Typography } from "@inglorious/ui/typography"',
      ]
    : []
  if (app.i18n) {
    imports.push(
      `import { t } from "${importPath(app.layout.notFound, "src/i18n")}"`,
    )
  }
  const text = (key) =>
    app.i18n ? `{{ t("notFound.${key}") }}` : LANGUAGES.en.texts.notFound[key]
  return `${script(imports, [])}<template>
${column(app, [
  title(app, text("title")),
  body(app, text("body")),
  app.ui
    ? `  <Link href="/">${text("home")}</Link>`
    : `  <p>
    <a href="/">${text("home")}</a>
  </p>`,
])}
</template>
`
}

export function messageSource(app) {
  const imports = app.i18n
    ? [`import { t } from "${importPath(app.layout.message, "src/i18n")}"`]
    : []
  const who = "entity.isUpperCase ? entity.who.toUpperCase() : entity.who"
  const span = app.i18n
    ? `  <span @click="click">{{
    t("message.hello", {
      who: ${who},
    })
  }}</span>`
    : `  <span @click="click"
    >Hello
    {{ ${who} }}</span
  >`
  const scriptBody = [
    ...(imports.length ? [importBlock(imports), ""] : []),
    "const click = (entity) => (entity.isUpperCase = !entity.isUpperCase)",
  ]
  return `<script>
${scriptBody.join("\n")}
</script>

<template>
${span}
</template>
`
}

function script(imports, locals) {
  if (!imports.length && !locals.length) return ""
  const parts = []
  if (imports.length) parts.push(importBlock(imports))
  if (locals.length) parts.push(locals.join("\n"))
  return `<script>
${parts.join("\n\n")}
</script>

`
}

function uiShell(app, { label, quotedLabel, pages, content }) {
  const nav = []
  if (app.links) {
    nav.push(
      ...pages.map(
        (page) =>
          `        <Link href="${page.path}">${label(page.key, page.text)}</Link>`,
      ),
    )
  }
  if (app.isLanguageInBar) {
    nav.push(`        <Select
          :value="i18n.locale"
          :options="i18n.languages"
          size="sm"
          :ariaLabel="t('language')"
          :onChange="(locale) => api.notify('#i18n:localeChange', locale)"
        />`)
  }
  if (app.auth && !app.routing) nav.push('        {{ api.render("auth") }}')
  const navBlock = nav.length
    ? `
      <Flex element="nav" align="center" gap="md" className="app-nav">
${nav.join("\n")}
      </Flex>
    `
    : ""
  // Each page's label by its path, for the bar's title.
  const labels = pages
    .map(
      (page) =>
        `            '${page.path}': ${quotedLabel(page.key, page.text)},`,
    )
    .join("\n")
  const barProps = app.tabs
    ? `
      :isElevated="false"
      :leading="MenuButton.render(api)"
      :title="
        Title.render({
          appName: '${app.appName}',
          page: {
${labels}
          }[router.path],
          isHome: router.path === '/',
        })
      "
    `
    : ` title="${app.appName}"`
  const appBar = nav.length
    ? `<AppBar${barProps}>${navBlock}</AppBar>`
    : `<AppBar${barProps}${app.tabs ? "" : " "}/>`

  const bar = `  <header${app.mobile ? ' class="pt-safe"' : ""}>
    ${appBar}
  </header>`
  const page = `  <main>
    <Container maxWidth="md">{{ ${content} }}</Container>
  </main>`

  if (!app.tabs) return `${bar}\n${page}`

  // A script's top-level constants are entity state here, not render
  // locals, so each list spells out its pages.
  const entries = (fieldsOf) =>
    pages.map((page) => {
      const fields = fieldsOf(page)
      const line = `        { ${fields.join(", ")} },`
      if (line.length <= LINE_WIDTH) return line
      return `        {
${fields.map((field) => `          ${field},`).join("\n")}
        },`
    })
  const icon = (page) =>
    page.icon
      ? [`icon: Icon.render({ icon: ${page.icon.name}, size: 'lg' })`]
      : []
  const items = entries((page) => [
    `id: '${page.path}'`,
    `primary: ${quotedLabel(page.key, page.text)}`,
    ...icon(page),
    `isSelected: router.path === '${page.path}'`,
    `onClick: () => openPage('${page.path}', api)`,
  ])
  const actions = entries((page) => [
    `value: '${page.path}'`,
    `label: ${quotedLabel(page.key, page.text)}`,
    ...icon(page),
  ])

  const labelProp = (name, key) =>
    app.i18n
      ? `:${name}="${shellLabel(app, key, "'")}"`
      : `${name}=${shellLabel(app, key)}`

  return `  <Drawer
    :isOpen="shell.isDrawerOpen"
    :isHidden="shell.isDrawerHidden"
    :isCollapsed="shell.isDrawerCollapsed"
    title="${app.appName}"
    className="app-drawer pt-safe"
    ${labelProp("closeLabel", "close")}
    ${labelProp("collapseLabel", "collapse")}
    ${labelProp("expandLabel", "expand")}
    :onClose="() => api.notify('#shell:drawerClose')"
    :onCollapseToggle="() => api.notify('#shell:drawerCollapseToggle')"
  >
    <List
      :isInset="true"
      padding="sm"
      :items="[
${items.join("\n")}
      ]"
    />
  </Drawer>
${bar}
${page}
  <footer class="pb-safe">
    <BottomNavigation
      :value="router.path"
      :actions="[
${actions.join("\n")}
      ]"
      :onChange="(path) => openPage(path, api)"
    />
  </footer>`
}

function plainShell(app, { label, pages, content }) {
  const nav = app.routing
    ? pages.map(
        (page) =>
          `      <a href="${page.path}">${label(page.key, page.text)}</a>`,
      )
    : []
  if (app.isLanguageInBar) {
    nav.push(`      <select
        :aria-label="t('language')"
        @change="
          (event) => api.notify('#i18n:localeChange', event.target.value)
        "
      >
        <option
          v-for="language in i18n.languages"
          :key="language.value"
          :value="language.value"
          :selected="language.value === i18n.locale"
        >
          {{ language.label }}
        </option>
      </select>`)
  }
  if (app.auth && !app.routing) nav.push('      {{ api.render("auth") }}')
  const navBlock = nav.length
    ? `
    <nav class="app-nav">
${nav.join("\n")}
    </nav>`
    : ""

  return `  <header>
    <strong>${app.appName}</strong>${navBlock}
  </header>
  <main>{{ ${content} }}</main>`
}
