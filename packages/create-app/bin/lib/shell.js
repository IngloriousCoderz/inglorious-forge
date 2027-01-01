import { SHELL_TEXTS } from "./features.js"
import { importBlock } from "./imports.js"
import { importPath } from "./source.js"

/** A label of the shell, as an expression: quoted for where it is written. */
export function shellLabel(app, key, quote = '"') {
  return app.i18n
    ? `t(${quote}shell.${key}${quote})`
    : `${quote}${SHELL_TEXTS.en[key]}${quote}`
}

/**
 * The state of an app shell's drawer and the pieces of its bar. It is lit-html
 * in every syntax, like the prompts.
 */
export function shellSource(app) {
  const ts = app.isTypeScript
  const imports = [
    'import { Icon } from "@inglorious/ui/icon"',
    'import { IconButton } from "@inglorious/ui/icon-button"',
    'import { html } from "@inglorious/web"',
  ]
  if (app.i18n) {
    imports.push(
      `import { t } from "${importPath(app.layout.shell, "src/i18n")}"`,
    )
  }
  if (ts) imports.push('import type { AppApi, ShellType } from "#types"')
  const api = ts ? "api: AppApi" : "api"
  const titleProps = ts
    ? `interface TitleProps {
  appName: string
  page?: string
  isHome: boolean
}

`
    : ""

  return `${importBlock(imports)}

// Where the drawer docks beside the page, as in ../style.css.
const DOCKED_QUERY = "(min-width: 64rem)"

const MENU_ICON = {
  width: 24,
  height: 24,
  body: '<path fill="currentColor" d="M3 18v-2h18v2zm0-5v-2h18v2zm0-5V6h18v2z"/>',
}

${titleProps}/** The drawer: it docks, hides or shrinks beside the page, or opens over it. */
export const Shell${ts ? ": ShellType" : ""} = {
  create(entity) {
    entity.isDrawerOpen = false
    entity.isDrawerHidden = false
    entity.isDrawerCollapsed = false
  },

  drawerToggle(entity, { isDocked }) {
    if (isDocked) entity.isDrawerHidden = !entity.isDrawerHidden
    else entity.isDrawerOpen = !entity.isDrawerOpen
  },

  drawerClose(entity) {
    entity.isDrawerOpen = false
  },

  drawerCollapseToggle(entity) {
    entity.isDrawerCollapsed = !entity.isDrawerCollapsed
  },
}

/** Opens a top-level page, from the drawer or the tab bar. */
export function openPage(${ts ? "path: string, api: AppApi" : "path, api"}) {
  api.notify("#shell:drawerClose")
  api.notify("#router:navigate", { to: path, replace: true })
}

export const MenuButton = {
  render(${api}) {
    return IconButton.render({
      icon: Icon.render({ icon: MENU_ICON, size: "lg" }),
      variant: "ghost",
      color: "secondary",
      shape: "round",
      ariaLabel: ${shellLabel(app, "toggle")},
      className: "app-menu-button",
      onClick: () =>
        api.notify("#shell:drawerToggle", {
          isDocked: matchMedia(DOCKED_QUERY).matches,
        }),
    })
  },
}

/**
 * The bar's title: the page's, which is its heading. The home page has a
 * heading of its own, so there the bar shows the app's name, unless the drawer
 * beside the page already does.
 */
export const Title = {
  render({ appName, page, isHome }${ts ? ": TitleProps" : ""}) {
    // Away from the tabs, a page has a heading of its own.
    if (!isHome && !page) return html\`<span>\${appName}</span>\`
    if (!isHome) return html\`<h1>\${page}</h1>\`
    return html\`<span class="app-brand">\${appName}</span
      ><span class="app-brand-alt">\${page}</span>\`
  },
}
`
}
