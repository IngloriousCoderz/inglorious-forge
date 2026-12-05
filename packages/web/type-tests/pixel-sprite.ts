import { html } from "@inglorious/web"
import { pixelSprite } from "@inglorious/web/rendering/pixel-sprite"

const BIT = ["..AA..", ".APPA.", "..AA.."]
const PALETTE = { A: "var(--accent)", P: "#ece8df", h: null }

html`<h1>${pixelSprite(BIT, PALETTE, { class: "logo", label: "Bit" })}</h1>`
html`${pixelSprite(BIT, PALETTE)}`

// @ts-expect-error -- a palette maps characters to colours
pixelSprite(BIT, { A: 1 })
