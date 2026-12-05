import type { TemplateResult } from "lit-html"

import { html } from "../types"
import { spread } from "../types/directives/spread"
import { staticHtml, unsafeStatic } from "../types/rendering/static"

const rest: Record<string, unknown> = { href: "/about", "aria-label": "About" }

const link: TemplateResult = html`<a class="link" ${spread(rest)}>About</a>`
const tag = unsafeStatic("nav")
const nav: TemplateResult = staticHtml`<${tag} ${spread({ id: "main" })}></${tag}>`

// @ts-expect-error spread takes an object of props
spread("href")

export { link, nav }
