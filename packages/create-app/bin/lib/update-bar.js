import { importBlock } from "./imports.js"
import { importPath } from "./source.js"

const DIR = "src/common"

/**
 * The bar that offers a version that landed while the app is in use, from the
 * service worker or, in the native apps, from a live update. Lit-html in every
 * syntax, like the prompts it shares its place with.
 *
 * @param {{ pwa: boolean, nativeUpdate: boolean, ui: boolean, i18n: boolean, ext: string, isTypeScript: boolean }} app
 * @returns {Record<string, string>} Sources by file path.
 */
export function updateBarFiles(app) {
  return { [`${DIR}/update-bar.${app.ext}`]: updateBarSource(app) }
}

function updateBarSource(app) {
  const imports = app.ui
    ? [
        'import { Button } from "@inglorious/ui/button"',
        'import { Snackbar } from "@inglorious/ui/snackbar"',
      ]
    : ['import { html } from "@inglorious/web"']
  if (app.i18n) {
    imports.push(`import { t } from "${importPath(DIR, "src/i18n")}"`)
  }
  if (app.isTypeScript) imports.push('import type { AppApi } from "#types"')

  const annotation = app.isTypeScript ? ": AppApi" : ""
  return `${importBlock(imports)}

// Left alone, the new version is applied the next time the app goes to the
// background.
export const UpdateBar = {
  render(api${annotation}) {
    const event = updateEvent(api)
    if (!event) return null

${app.ui ? snackbar(app) : plainBar(app)}
  },
}

function updateEvent(api${annotation}) {
${readyChecks(app)}
  return null
}
`
}

function snackbar(app) {
  const label = (key, text) =>
    app.i18n ? `t("update.${key}")` : JSON.stringify(text)
  return `    return Snackbar.render({
      isOpen: true,
      position: "bottom-center",
      message: ${label("ready", "New version available")},
      action: Button.render({
        color: "primary",
        size: "sm",
        onClick: () => api.notify(event),
        children: ${label("apply", "Update now")},
      }),
    })`
}

function plainBar(app) {
  const text = (key, plain) => (app.i18n ? `\${t("update.${key}")}` : plain)
  return `    return html\`<div class="app-prompt" role="status">
      <p>${text("ready", "New version available")}</p>
      <button @click=\${() => api.notify(event)}>${text("apply", "Update now")}</button>
    </div>\``
}

function readyChecks(app) {
  const always = app.isTypeScript ? "!" : ""
  return [app.pwa && "pwaUpdate", app.nativeUpdate && "liveUpdate"]
    .filter(Boolean)
    .map(
      (id) => `  if (api.getEntity("${id}")${always}.isUpdateReady) {
    return "#${id}:${id}Apply"
  }`,
    )
    .join("\n")
}
