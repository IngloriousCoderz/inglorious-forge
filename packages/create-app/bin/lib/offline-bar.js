import { OFFLINE_TEXTS } from "./features.js"
import { importBlock } from "./imports.js"
import { importPath } from "./source.js"

const DIR = "src/common"

/**
 * The bar that says there is no connection, in the apps that open without one.
 * Lit-html in every syntax, like the prompts it shares its place with.
 *
 * @param {{ ui: boolean, i18n: boolean, ext: string, isTypeScript: boolean }} app
 * @returns {Record<string, string>} Sources by file path.
 */
export function offlineBarFiles(app) {
  return { [`${DIR}/offline-bar.${app.ext}`]: offlineBarSource(app) }
}

function offlineBarSource(app) {
  const imports = [
    app.ui
      ? 'import { Snackbar } from "@inglorious/ui/snackbar"'
      : 'import { html } from "@inglorious/web"',
  ]
  if (app.i18n) {
    imports.push(`import { t } from "${importPath(DIR, "src/i18n")}"`)
  }
  if (app.isTypeScript) imports.push('import type { AppApi } from "#types"')

  const annotation = app.isTypeScript ? ": AppApi" : ""
  const always = app.isTypeScript ? "!" : ""
  return `${importBlock(imports)}

/** Says that there is no connection, for as long as there is none. */
export const OfflineBar = {
  render(api${annotation}) {
    if (api.getEntity("networkStatus")${always}.isOnline) return null
${app.ui ? snackbar(app) : plainBar(app)}
  },
}
`
}

function snackbar(app) {
  return `    return Snackbar.render({
      isOpen: true,
      position: "bottom-center",
      message: ${app.i18n ? 't("offline")' : JSON.stringify(OFFLINE_TEXTS.en)},
    })`
}

function plainBar(app) {
  return `    return html\`<div class="app-prompt" role="status">
      <p>${app.i18n ? '${t("offline")}' : OFFLINE_TEXTS.en}</p>
    </div>\``
}
