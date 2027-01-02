import { selectChange } from "./app-lit.js"
import { importBlock } from "./imports.js"
import { importPath } from "./source.js"

const DIR = "src/common"

/**
 * The language, on the sign-in screen and among the person's preferences.
 * Lit-html in every syntax, like the pages that hold it.
 *
 * @param {{ ui: boolean, ext: string, isTypeScript: boolean }} app
 * @returns {Record<string, string>} Sources by file path.
 */
export function languagePickerFiles(app) {
  return { [`${DIR}/language-picker.${app.ext}`]: languagePickerSource(app) }
}

function languagePickerSource(app) {
  const ts = app.isTypeScript
  const imports = [
    app.ui
      ? 'import { Select } from "@inglorious/ui/select"'
      : 'import { html } from "@inglorious/web"',
    `import { t } from "${importPath(DIR, "src/i18n")}"`,
    ...(ts ? ['import type { AppApi } from "#types"'] : []),
  ]
  return `${importBlock(imports)}

export const LanguagePicker = {
  render(api${ts ? ": AppApi" : ""}) {
    const i18n = api.getEntity("i18n")${ts ? "!" : ""}
${app.ui ? select(app) : plainSelect(app)}
  },
}
`
}

function select(app) {
  const locale = app.isTypeScript ? "locale: string" : "locale"
  return `    return Select.render({
      label: t("language"),
      value: i18n.locale,
      options: i18n.languages,
      isFullWidth: true,
      onChange: (${locale}) => api.notify("#i18n:localeChange", locale),
    })`
}

function plainSelect(app) {
  return `    return html\`<label>
      \${t("language")}
      <select
        @change=\${${selectChange(app, "        ")}}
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
      </select>
    </label>\``
}
