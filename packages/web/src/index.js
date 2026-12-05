import { html as litHtml, svg as litSvg } from "lit-html"

import { withSpread } from "./rendering/spread/with-spread.js"

export { mount } from "./rendering/mount.js"
export { nothing } from "lit-html"

/** lit-html's `html`, which also expands `spread()` from `directives/spread`. */
export const html = withSpread(litHtml)

/** lit-html's `svg`, which also expands `spread()` from `directives/spread`. */
export const svg = withSpread(litSvg)
