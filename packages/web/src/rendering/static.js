import { html as litStaticHtml } from "lit-html/static.js"

import { withSpread } from "./spread/with-spread.js"

export { unsafeStatic } from "lit-html/static.js"

/** lit-html's static `html`, which also expands `spread()` from `directives/spread`. */
export const staticHtml = withSpread(litStaticHtml)
