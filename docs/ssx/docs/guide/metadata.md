---
title: "Metadata, Sitemap and RSS"
description: "Page titles and meta tags, and the feeds generated from them."
---

# Metadata, Social Cards, Sitemap and RSS

What a page says about itself goes in its `metadata`, which also feeds the sitemap and the RSS feed.

## Page Metadata

Export metadata for HTML `<head>`. The `metadata` export can be a plain object or a function:

```javascript
export const Index = {
  render() {
    return html`<h1>Home</h1>`
  },
}

// Static metadata
export const metadata = {
  title: "My Site",
  meta: {
    description: "An awesome static site",
    "og:image": "/og-image.png",
  },
}

// Or dynamic metadata (uses entity data)
export const metadata = (entity) => ({
  title: `${entity.user.name}'s Profile`,
  meta: {
    description: entity.user.bio,
    "og:image": entity.user.avatar,
  },
})
```

The server writes all of this into the HTML of each page. When the visitor then navigates on the client, SSX applies the new page's `title`, `meta` and `lang`, merged over the defaults in `src/site.config.js` the same way the server merges them. Values computed from entity data are applied once that data arrives. Only meta tags named by a page or the site config are touched; any others your layout writes stay as they are.

The document language comes from the page's `lang`, then from its locale on an [internationalized](./i18n.md) site, then from the `lang` in `src/site.config.js`, so screen readers pronounce each page in its own language. The `dir` of `<html>` follows that language, `rtl` for scripts such as Arabic and Hebrew, unless the page's `dir` says otherwise. A custom `layout` receives both as `lang` and `dir`, and should write them on `<html>`.

After each client-side navigation SSX also does what a full page load does for assistive technology, through the router's [accessible navigation](https://inglorious.dev/web/featured/router#accessible-navigation): it announces the new page title, once any data it depends on has arrived, and moves focus back to the top of the document. A link with `data-is-focus-kept` leaves focus where it is.

`styles`, `scripts` and `head` are applied by the server only, so they reflect the page the visitor landed on. Import page-specific CSS from the page module instead, and Vite will load it when the page does.

## Social Cards

`ssx cards` draws the images link previews show, the ones `og:image` points to. Describe them in `src/social-cards.js` (or `.ts`) with the same components as your pages, and it takes a picture of each one with headless Chrome:

```javascript
// src/social-cards.js
import { html } from "@inglorious/web"

import { Logo } from "@/components/logo"

import css from "./social-cards.css?inline"

const TITLES = { en: "Hello, world", it: "Ciao, mondo" }

export default Object.entries(TITLES).map(([lang, title]) => ({
  file: `og-${lang}.png`,
  lang,
  css,
  body: html`${Logo.render()}
    <h1>${title}</h1>`,
}))
```

Each card has a `file` name and a `body`, an HTML string or a lit template, and optionally its `css`, its `lang`, its `width` and `height`, 1200×630 by default, the size Open Graph asks for, and its `colorScheme`: cards see `prefers-color-scheme: light` whatever the system uses, unless they ask for `"dark"`. The module can also export a function that returns the cards, async if it needs to load data. It loads through Vite, as pages do, so aliases, TypeScript and CSS with `?inline` work.

The images are written to `public/`, so the build copies them and pages point to them like any other file: `"og:image": "https://example.com/og-en.png"`. Relative URLs in a card, such as `url("fonts/inter.woff2")`, resolve against `public/` too, so cards use the site's own fonts and images.

`ssx cards` uses the Chrome or Chromium installed on the machine, looking for it in the usual places; set `CHROME_PATH` or pass `--chrome` to use another one. Run it when the cards change and commit the images, as you would any other asset.

## Sitemap & RSS Generation

SSX automatically generates `sitemap.xml` and `rss.xml` based on your pages. Configure them in `src/site.config.js`:

```javascript
export default {
  // Basic metadata
  title: "My Awesome Site",
  meta: {
    description: "A site built with SSX",
    "og:type": "website",
    "og:site_name": "My Site",
  },

  // Sitemap configuration
  sitemap: {
    hostname: "https://myblog.com",
    filter: (page) => !["/admin", "/draft-*", "/test"].includes(page.pattern),
    defaults: {
      changefreq: "weekly",
      priority: 0.5,
    },
  },

  // RSS configuration
  rss: {
    title: "My Blog",
    description: "Latest posts from my blog",
    link: "https://myblog.com",
    feedPath: "/feed.xml",
    language: "en",
    copyright: "© 2026 My Blog",
    maxItems: 10,
    filter: (page) => page.path.startsWith("/posts/"),
  },
}
```

The feed lists the pages `rss.filter` lets through, newest `pubDate` first. Pages without a `changefreq` or `priority` get the sitemap's `defaults`.
