import { html } from "@inglorious/web"

import type { SocialCards } from "../types/index"

export const cards: SocialCards = [
  { file: "og-en.png", lang: "en", body: html`<h1>Hello</h1>` },
  { file: "og-it.png", body: "<h1>Ciao</h1>", css: "h1 { color: red }" },
]

export const lazyCards: SocialCards = async () => [
  {
    file: "og.png",
    body: "<h1>Hi</h1>",
    width: 800,
    height: 418,
    colorScheme: "dark",
  },
]

// @ts-expect-error - a card needs a file name
export const nameless: SocialCards = [{ body: "<h1>Hi</h1>" }]
