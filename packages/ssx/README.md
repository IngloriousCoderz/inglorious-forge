# @inglorious/ssx

[![NPM version](https://img.shields.io/npm/v/@inglorious/ssx.svg)](https://www.npmjs.com/package/@inglorious/ssx)  
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**Static Site Xecution** - Pre-rendered sites with [@inglorious/web](https://www.npmjs.com/package/@inglorious/web): static-site generation, server-side rendering on demand, client-side hydration, API routes and zero-config routing.

SSX renders your entity-based web apps to HTML on the server, then hydrates them in the browser. Pages are generated at build time as static files, or rendered on each request when they need fresh data or per-request behavior: one page can be static and the next server-rendered. Think Next.js or Astro, but with the simplicity and predictability of Inglorious Web's entity architecture.

---

## Why SSX?

### ⚡️ Fast by Default

- **Pre-rendered HTML** - Every page arrives as HTML, built ahead or rendered on request
- **Instant load times** - Static pages need no server work at all
- **CDN-ready** - A static site deploys anywhere static files are served
- **Perfect Lighthouse scores** - SEO and performance out of the box

### 🎯 Simple Architecture

- **Static or server-rendered** - Pure static files, or a server for the pages that need one
- **No complex build configs** - Convention over configuration
- **File-based routing** - Pages are just files in `src/pages/`
- **Entity-based state** - Same familiar patterns from @inglorious/web

### 🔥 Modern DX

- **Hot reload dev server** - See changes instantly
- **Lazy-loaded routes** - Code splitting automatically
- **lit-html hydration** - Interactive UI without the bloat
- **TypeScript ready** - Write your pages and entities in TypeScript
- **Image optimization** - Automatic compression for static assets
- **Markdown support** - Built-in support for `.md` pages with code highlighting and math

### 🚀 Production Ready

- **Automatic code splitting** - Per-page bundles
- **Optimized builds** - Minified, tree-shaken output
- **Source maps** - Debug production like development
- **Error boundaries** - Graceful failure handling
- **Serverless functions** - API routes with Web Fetch API

---

## Quick Start

### Installation

```bash
pnpm add @inglorious/ssx @inglorious/store @inglorious/web
```

### Create Your First Site

```bash
pnpm create @inglorious/app my-site --template=ssx-js
cd my-site
pnpm dev
```

Or manually:

### TypeScript Example

```typescript
// src/pages/index.ts
import { html } from "@inglorious/web"

// You can import API for type safety, though it's optional
// import type { API } from "@inglorious/web"

export const Index = {
  render(/* entity: any, api: API */) {
    return html`
      <div>
        <h1>Welcome to SSX!</h1>
        <p>This page was pre-rendered at build time.</p>
        <nav>
          <a href="/about">About</a>
        </nav>
      </div>
    `
  },
}
```

### JavaScript Example

```javascript
// src/pages/index.js
import { html } from "@inglorious/web"

export const Index = {
  render() {
    return html`
      <div>
        <h1>Welcome to SSX!</h1>
        <p>This page was pre-rendered at build time.</p>
        <nav>
          <a href="/about">About</a>
        </nav>
      </div>
    `
  },
}

export const metadata = {
  title: "Home",
  meta: {
    description: "Welcome to our site",
    "og:image": "/og-image.png",
  },
}
```

### Development

```bash
pnpm dev
# → Dev server at http://localhost:3000
```

### Build

```bash
pnpm build
# → Static site in dist/
```

### Preview

```bash
pnpm preview
# → Production server at http://localhost:3000 (serves static files + API routes)
```

Or use the CLI directly:

```bash
pnpm exec ssx serve
```

Deploy `dist/` to:

- **Vercel** - Zero config
- **Netlify** - Drop folder
- **GitHub Pages** - Push and done
- **Cloudflare Pages** - Instant edge
- **Any CDN** - It's just files!

---

## Features

### ⚙️ Rendering Modes: SSG and SSR

Every page is rendered to HTML on the server and hydrated in the browser. What changes is _when_ it is rendered:

- **Static (the default).** `ssx build` renders the page once and writes it to `dist/`. Its `load` runs at build time.
- **Server-rendered.** A page that exports `ssr` is rendered on each request, with its `load` run for that request, so it can show fresh data or vary per request:

```javascript
// src/pages/checkout.js
import { html } from "@inglorious/web"

export const ssr = true

export async function load(entity) {
  entity.checkout = await fetchCheckoutDetails()
}

export const Checkout = {
  render(entity) {
    return html`<h1>Checkout</h1>
      <p>${entity.checkout?.status}</p>`
  },
}
```

Each request gets a store of its own, so one visitor's data never reaches another's page. `load` gets the page with the `request`, a Web Fetch API `Request` like the one API routes get, to read headers and cookies from:

```javascript
export const ssr = true

export async function load(entity, page) {
  const session = page.request.headers.get("cookie")
  entity.orders = await getOrders(session)
}
```

A dynamic route that exports `ssr` needs no `staticPaths`: any path its pattern matches is a page, and `page.params` come from the URL. `src/pages/orders/_id.js` answers `/orders/42`, with `page.params.id === "42"`, and every other order alike.

#### Deploying

| The site has…           | Build       | Run in production                              | Serves                                                      |
| ----------------------- | ----------- | ---------------------------------------------- | ----------------------------------------------------------- |
| Only static pages       | `ssx build` | Any static host, or `ssx serve` for API routes | `dist/`, and `src/api/` with `ssx serve`                    |
| Pages that export `ssr` | —           | `ssx ssr`                                      | Every page, rendered on request, the API routes, and assets |

`ssx build` skips the pages that export `ssr`, and `ssx serve` only serves what the build wrote, so a site with server-rendered pages runs on `ssx ssr`. It renders every page on request, static ones included, from your sources through Vite, with no build step. In development, `ssx dev` renders every page on request as well.

A static dynamic route lists its paths with [`staticPaths`](#-dynamic-routes-with-staticpaths), as the build has to know them; a server-rendered one does not.

### 🪪 Social Cards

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

### 🗺️ Sitemap & RSS Generation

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

### 📁 File-Based Routing

Your file structure defines your routes:

```
src/pages/
├── index.js          → /
├── about.js          → /about
├── blog.js           → /blog
└── posts/
    └── _slug.js      → /posts/:slug
```

Dynamic routes use underscore prefix: `_id.js`, `_slug.js`, etc.

### 🌍 Internationalization (i18n)

Configure locales in `src/site.config.js`:

```javascript
export default {
  i18n: {
    defaultLocale: "en",
    locales: ["en", "it", "pt"],
    localeDetection: true, // move pages to the visitor's locale
  },
}
```

SSX generates localized variants for both static and dynamic pages:

- Static page `src/pages/about.js`:
  - `/about` (default locale)
  - `/it/about`
  - `/pt/about`
- Dynamic page `src/pages/posts/_slug.js` with `staticPaths()`:
  - `/posts/hello-world`
  - `/it/posts/hello-world`
  - `/pt/posts/hello-world`

On the client, SSX automatically keeps `entity.locale` in sync on navigation (`routeChange`), so pages can usually just render from `entity.locale`:

```javascript
const messages = {
  en: "Hello world!",
  it: "Ciao mondo!",
  pt: "Olá mundo!",
}

export const Hello = {
  render(entity) {
    return html`<h1>${messages[entity.locale] ?? messages.en}</h1>`
  },
}
```

SSX automatically injects `page.locale` into `entity.locale` during server-side build/render too, so `load` is optional for locale initialization.

If you need custom behavior, you can still override it in `load`:

```javascript
export async function load(entity, page) {
  entity.locale = page.locale || "en"
}
```

Notes:

- The default locale is not prefixed (`/about`, not `/en/about`).
- Locale-prefixed routes are handled in both build output and client-side navigation.
- SSX picks the locale; to translate strings (catalogues, plurals, dates, markup in translations), use [`@inglorious/i18n`](https://www.npmjs.com/package/@inglorious/i18n) with its entity named `i18n`. SSX switches it to the locale of each page and loads that catalogue before `load` runs and the page renders, on the server and before the client hydrates, so translations always match the URL rather than the browser's language. Translate inside `render`, `load` or a `metadata` function rather than when a module is imported, so each page gets its own language. Create it with `isServerRendered: true`, so the browser starts in the language the server rendered instead of first loading the catalogue of its own language: `createI18n({ catalogues, isServerRendered: true })`.

#### Alternate links

Each page links its versions in the other locales for search engines, with `x-default` for the default locale:

```html
<link rel="alternate" hreflang="en" href="https://example.com/about" />
<link rel="alternate" hreflang="it" href="https://example.com/it/about" />
<link rel="alternate" hreflang="x-default" href="https://example.com/about" />
```

Search engines want full URLs: they start with `sitemap.hostname`, as the sitemap's do, and have paths only without one. With `trailingSlash: true`, the paths end in a slash. To write your own, turn them off with `i18n: { alternates: false }`.

#### Locale detection

With `localeDetection`, pages move to the visitor's locale before they show:

```javascript
export default {
  i18n: {
    defaultLocale: "en",
    locales: ["en", "it", "pt"],
    localeDetection: true,
  },
}
```

- The visitor's locale is the one they chose, else the first of the browser's languages the site has (`it-CH` picks `it`), else the default locale.
- Without a choice, only pages in the default locale move. A link to `/it/about` was meant, and crawlers, which have no choice saved and usually read English, still reach every locale.
- A choice is remembered in `localStorage`, and from then on every page moves to it. Moving to a page in another locale, as with a language link, is a choice already. For a switch that stays on the page, call `saveLocale`:

```javascript
import { saveLocale } from "@inglorious/ssx/client"

saveLocale("it")
```

- The page moves with an inline script at the top of its `<head>`, so it shows only in the right locale. The query and the hash go along.

### ⚛️ Entity-Based State and Behavior

```javascript
// src/pages/about.js
import { html } from "@inglorious/web"

export const About = {
  click(entity) {
    entity.name += "!"
  },

  render(entity, api) {
    return html`<h1>
      About
      <span @click=${() => api.notify(`#${entity.id}:click`)}
        >${entity.name}</span
      >
    </h1>`
  },
}
```

```javascript
// src/store/entities.js
export const entities = {
  about: {
    type: "About",
    name: "Us",
  },
}
```

### 🔄 Data Loading

Load a page's data with the `load` export: at build time for a static page, on each request for one that exports `ssr`:

```javascript
// src/pages/blog.js
import { html } from "@inglorious/web"

export const Blog = {
  render(entity) {
    return html`
      <h1>Blog Posts</h1>
      <ul>
        ${entity.posts?.map(
          (post) => html`
            <li>
              <a href="/posts/${post.id}">${post.title}</a>
            </li>
          `,
        )}
      </ul>
    `
  },
}

// Runs on the server, before the page renders
export async function load(entity) {
  const response = await fetch("https://api.example.com/posts")
  entity.posts = await response.json()
}

export const metadata = {
  title: "Blog",
}
```

The `load` function runs on the server: during the build for a static page, on every request for a server-rendered one. Its data is serialized into the HTML and available immediately on the client.

### 🎨 Dynamic Routes with `staticPaths`

Generate multiple pages from data:

```javascript
// src/pages/posts/_slug.js
import { html } from "@inglorious/web"

export const Post = {
  render(entity) {
    return html`
      <article>
        <h1>${entity.post.title}</h1>
        <div>${entity.post.body}</div>
      </article>
    `
  },
}

// Load data for a specific post
export async function load(entity, page) {
  const response = await fetch(
    `https://api.example.com/posts/${page.params.slug}`,
  )
  entity.post = await response.json()
}

// Tell SSX which pages to generate
export async function staticPaths() {
  const response = await fetch(`https://api.example.com/posts`)
  const posts = await response.json()

  return posts.map((post) => ({
    params: { slug: post.slug },
    path: `/posts/${post.slug}`,
  }))
}

export const metadata = (entity) => ({
  title: entity.post?.title ?? "Post",
  meta: {
    description: entity.post?.excerpt,
  },
})
```

### 📄 Page Metadata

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

### 🔥 Client-Side Hydration

Pages hydrate automatically with lit-html. Interactivity works immediately:

```javascript
export const Counter = {
  click(entity) {
    entity.count++
  },

  render(entity, api) {
    return html`
      <div>
        <p>Count: ${entity.count}</p>
        <button @click=${() => api.notify(`#${entity.id}:click`)}>
          Increment
        </button>
      </div>
    `
  },
}
```

The HTML is pre-rendered on the server. When JavaScript loads, lit-html hydrates the existing DOM and wires up event handlers. No flash of unstyled content, no duplicate rendering.

### 🧭 Client-Side Navigation

After hydration, navigation is instant:

```javascript
// Links navigate without page reload
;<a href="/about">About</a> // Client-side routing

// Programmatic navigation
api.notify("navigate", "/posts")

// With options
api.notify("navigate", {
  to: "/posts/123",
  replace: true,
})
```

Routes are lazy-loaded on demand, keeping initial bundle size small.

### 🎨 Styles

Import CSS where it's used, as in any Vite app: CSS modules, a component's `style.css`, a package's stylesheet. `ssx build` links what each page needs in that page's HTML, so it is styled before any JavaScript runs:

```javascript
// src/pages/about.js
import { html } from "@inglorious/web"

import styles from "./about.module.css"

export const About = {
  render() {
    return html`<h1 class=${styles.title}>About</h1>`
  },
}
```

`ssx dev` and `ssx ssr` link them too, straight from the sources, so pages don't flash unstyled in development either. Vite's client keeps those links current as you edit, without injecting the same styles a second time.

For stylesheets in `public/`, list them in `site.config.js` as `styles`: every page links them.

### 🖼️ Image Optimization

SSX includes built-in image optimization using `vite-plugin-image-optimizer`.

- **Automatic compression** - PNG, JPEG, GIF, SVG, WebP, and AVIF are compressed at build time
- **Lossless & lossy** - Configurable settings via `vite` config in `site.config.js`

### 📝 Markdown Support

SSX treats `.md` files as first-class pages. You can create `src/pages/post.md` and it will be rendered automatically.

- **Frontmatter** - Metadata is exported as `metadata`
- **Code highlighting** - Built-in syntax highlighting with `highlight.js`
- **Math support** - LaTeX support via `katex` (use `$E=mc^2$` or `$$...$$`)
- **Mermaid diagrams** - Use `mermaid` code blocks (requires client-side mermaid.js)

Configure the syntax highlighting theme in `site.config.js`:

```javascript
export default {
  markdown: {
    theme: "monokai", // default: "github-dark"
  },
}
```

Example markdown file:

```markdown
---
title: My Post
---

# Hello World

This is a markdown page.
```

### 🧩 JSX and Vue Pages

Pages can be written in JSX or Vue-like templates instead of lit-html. Add the plugin to the `vite` config in `site.config.js`, and SSX uses it both to render pages at build time and to hydrate them in the browser:

```javascript
import { jsx } from "@inglorious/vite-plugin-jsx"

export default {
  vite: {
    plugins: [jsx()],
  },
}
```

With [`@inglorious/vite-plugin-jsx`](https://www.npmjs.com/package/@inglorious/vite-plugin-jsx), pages are `.jsx` or `.tsx` files, exporting their type and `metadata` as usual.

With [`@inglorious/vite-plugin-vue`](https://www.npmjs.com/package/@inglorious/vite-plugin-vue), a `.vue` file only exports its type, so SSX does not route it. Each page is a `.js` or `.ts` module that re-exports the type from its `.vue` file, next to its `metadata`:

```javascript
// src/pages/about.js
export { About } from "./about.vue"

export const metadata = {
  title: "About",
}
```

`create-app` sets either up with `--template=ssx-js --syntax=jsx` or `--syntax=vue`.

### ⚡ Serverless Functions (API Routes)

SSX supports serverless functions for dynamic API endpoints. Create files in `src/api/` that export HTTP method handlers:

```
src/api/
├── posts.js        → /api/posts
├── posts/
│   └── [id].js     → /api/posts/:id (alternative structure)
└── users.js        → /api/users
```

#### Basic Example

```javascript
// src/api/posts.js
export async function GET(request) {
  const posts = [
    { id: 1, title: "Hello World" },
    { id: 2, title: "My Second Post" },
  ]

  return Response.json(posts)
}

export async function POST(request) {
  const body = await request.json()
  // Save to database...
  return Response.json({ created: body }, { status: 201 })
}
```

#### Dynamic Routes

For routes like `/api/posts/:id`, export a single handler that parses the URL:

```javascript
// src/api/posts.js
import { data } from "./posts-data.js"

export async function GET(request) {
  const url = new URL(request.url)
  const segments = url.pathname.split("/").filter(Boolean)
  const id = segments[1] // /api/posts/:id

  if (id) {
    const post = data.find((post) => post.id === id)
    if (!post) {
      return Response.json({ error: "Not found" }, { status: 404 })
    }
    return Response.json(post)
  }

  return Response.json(data)
}
```

#### Using with Pages

Fetch from your API in `routeChange` for client-side navigation, and use direct imports in `load` for build-time:

```javascript
// src/pages/posts/_slug.js
import { html } from "@inglorious/web"

export const Post = {
  async routeChange(entity, { route, params }, api) {
    if (route !== entity.type) return

    const entityId = entity.id
    const response = await fetch(`/api/posts/${params.slug}`)
    const post = await response.json()
    post.body = renderMarkdown(post.body)
    api.notify(`#${entityId}:dataFetchSuccess`, post)
  },

  dataFetchSuccess(entity, post) {
    entity.post = post
  },

  render(entity) {
    return html`<h1>${entity.post?.title}</h1>`
  },
}

// Build-time: import directly (no HTTP overhead)
export async function load(entity, page) {
  const { data } = await import("../../api/posts.js")
  entity.post = data.find((p) => p.id === page.params.slug)
}
```

#### Request/Response API

Handlers receive a standard Web `Request` object and should return a `Response`:

```javascript
export async function GET(request) {
  // Access request properties
  const url = new URL(request.url)
  const search = url.searchParams.get("q")
  const headers = request.headers.get("authorization")

  // Return JSON response
  return Response.json({ results: [] })

  // Or custom response
  return new Response("Not found", { status: 404 })
}
```

#### Supported Methods

Export any of these HTTP methods: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `HEAD`, `OPTIONS`.

---

## CLI

SSX provides a simple CLI for building and developing:

### `ssx build`

Builds your static site:

```bash
pnpm ssx build [options]

Options:
  -c, --config <file>  Config file (default: "site.config.js")
  -r, --root <dir>     Source root directory (default: "src")
  -o, --out <dir>      Output directory (default: "dist")
  -i, --incremental    Enable incremental builds (default: true)
  -f, --force          Force clean build, ignore cache
```

### `ssx dev`

Starts the Vite development server on port 3000 with hot reload:

```bash
pnpm ssx dev [options]

Options:
  -c, --config <file>  Config file (default: "site.config.js")
  -r, --root <dir>     Source root directory (default: "src")
  -p, --port <port>    Dev server port (default: 3000)
```

### `ssx serve`

Serves the production build with static files and API routes. Pages that export `ssr` are not in the build: serve a site with them with `ssx ssr`.

```bash
pnpm ssx serve [options]

Options:
  -c, --config <file>  Config file (default: "site.config.js")
  -r, --root <dir>     Source root directory (default: ".")
  -o, --out <dir>      Output directory (default: "dist")
  -p, --port <port>    Server port (default: 3000)
```

### `ssx ssr`

Starts a server that renders every page on request, those that export `ssr` and static ones alike, and serves the API routes and assets. It renders from your sources through Vite, so it needs no `ssx build`:

```bash
pnpm ssx ssr [options]

Options:
  -c, --config <file>  Config file (default: "site.config.js")
  -r, --root <dir>     Root directory (default: ".")
  -p, --port <port>    Server port (default: 3000)
```

### `ssx cards`

Takes a picture of each card in `src/social-cards.js` with headless Chrome, and writes it to `public/` (see [Social Cards](#-social-cards)):

```bash
pnpm ssx cards [options]

Options:
  -c, --config <file>  Config file (default: "site.config.js")
  -r, --root <dir>     Root directory (default: ".")
  -o, --out <dir>      Output directory (default: "public")
  --cards <file>       Cards module, relative to src/ (default: "social-cards.js")
  --chrome <path>      Chrome binary (default: CHROME_PATH, or found)
```

---

## Project Structure

```
my-site/
├── src/
│   ├── pages/          # File-based routes
│   │   ├── index.js    # Home page
│   │   ├── about.js    # About page
│   │   └── posts/
│   │       ├── index.js    # /posts
│   │       └── _id.js      # /posts/:id
│   ├── api/            # Serverless functions
│   │   └── posts.js    # /api/posts
│   ├── store/          # Store configuration
│   │   └── entities.js     # Entity definitions
│   ├── social-cards.js # Link preview images (ssx cards)
│   └── types/          # Custom entity types (optional)
├── dist/               # Build output
├── package.json
└── site.config.js      # Site configuration
```

---

## Comparison to Other Tools

| Feature            | SSX         | Next.js  | Astro  | Eleventy |
| ------------------ | ----------- | -------- | ------ | -------- |
| Pre-rendered HTML  | ✅          | ✅       | ✅     | ✅       |
| SSR on request     | ✅          | ✅       | ✅     | ❌       |
| Client hydration   | ✅ lit-html | ✅ React | ✅ Any | ❌       |
| Client routing     | ✅          | ✅       | ✅     | ❌       |
| Lazy loading       | ✅          | ✅       | ✅     | ❌       |
| Entity-based state | ✅          | ❌       | ❌     | ❌       |
| Zero config        | ✅          | ❌       | ❌     | ❌       |
| Framework agnostic | ❌          | ❌       | ✅     | ✅       |

SSX is perfect if you:

- Want static site performance, with server rendering where it is needed
- Love entity-based architecture
- Prefer convention over configuration
- Need full client-side interactivity
- Don't want React/Vue lock-in

---

## Advanced Usage

### Site Configuration

Customize SSX behavior in `src/site.config.js`:

```javascript
export default {
  // Basic metadata
  lang: "en",
  charset: "UTF-8",
  title: "My Awesome Site",
  meta: {
    description: "A site built with SSX",
    "og:type": "website",
  },

  // Global assets
  prescripts: ["./gdpr.js"], // loaded first in <head>, before any other script (e.g. cookie consent)
  styles: ["./styles/reset.css", "./styles/theme.css"],
  scripts: ["./scripts/analytics.js"],

  // Build options
  rootDir: "src",
  outDir: "dist",
  publicDir: "public",
  favicon: "/favicon.ico",
  trailingSlash: true, // URLs SSX writes end in a slash: /about/

  // i18n routing
  i18n: {
    defaultLocale: "en",
    locales: ["en", "it", "pt"],
  },

  // Vite config passthrough
  vite: {
    server: {
      port: 3000,
      open: true,
    },
  },

  // Build hooks
  hooks: {
    beforeBuild: async (config) => console.log("Starting build..."),
    afterBuild: async (result) => console.log(`Built ${result.changed} pages`),
  },
}
```

### Environment Variables

Use Vite's environment variables:

```javascript
// Access in your code
const apiUrl = import.meta.env.VITE_API_URL

// .env file
VITE_API_URL=https://api.example.com
```

### Custom 404 Page

Create a fallback route:

```javascript
// src/pages/404.js
export const NotFound = {
  render() {
    return html`
      <div>
        <h1>404 - Page Not Found</h1>
        <a href="/">Go Home</a>
      </div>
    `
  },
}

export const metadata = {
  title: "404",
}
```

Register it in your router:

```javascript
// src/store/entities.js
import { setRoutes } from "@inglorious/web/router"

setRoutes({
  // ... other routes
  "*": "notFound", // Fallback
})
```

### Incremental Builds

SSX enables incremental builds by default. Only changed pages are rebuilt, dramatically speeding up your build process:

```bash
ssx build
# Only changed pages are rebuilt

ssx build --force
# Force a clean rebuild of all pages
```

Incremental builds respect your page dependencies and invalidate the cache when dependencies change.

---

## Component Compatibility

### Fully Supported

- All Inglorious Web built-in types (`form`, `router`)
- All [Inglorious UI](https://inglorious.dev/ui) components (controls, data display, navigation, feedback, layout, surfaces)
- Custom components using lit-html templates
- Plain HTML and CSS

### Limited Support

- Third-party Web Components (Shoelace, Material Web, etc.)
  - Will not appear in pre-rendered HTML
  - Require client-side JavaScript to initialize
  - Best used for client-only interactive features
  - Consider using Inglorious Web components for SSG content

---

## API Reference

### Build API

```javascript
import { build } from "@inglorious/ssx/build"

await build({
  rootDir: "src",
  outDir: "dist",
  configFile: "site.config.js",
  incremental: true,
  force: false,
})
```

### Dev Server API

```javascript
import { dev } from "@inglorious/ssx/dev"

await dev({
  rootDir: "src",
  port: 3000,
  configFile: "site.config.js",
})
```

### SSR Server API

Renders every page on request, and serves the API routes:

```javascript
import { ssr } from "@inglorious/ssx/ssr"

const server = await ssr({
  rootDir: ".",
  port: 3000,
  configFile: "site.config.js",
})

server.close()
```

### Production Server API

```javascript
import { serve } from "@inglorious/ssx/serve"

await serve({
  rootDir: ".",
  outDir: "dist",
  port: 3000,
  configFile: "site.config.js",
})
```

---

<!-- ## Examples

Check out these example projects:

- **[Basic Blog](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/examples/ssx-blog)** - Simple blog with posts
- **[Documentation Site](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/examples/ssx-docs)** - Multi-page docs
- **[E-commerce](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/examples/ssx-shop)** - Product catalog
- **[Portfolio](https://github.com/IngloriousCoderz/inglorious-forge/tree/main/examples/ssx-portfolio)** - Personal portfolio

--- -->

## Roadmap

- [x] TypeScript support
- [x] Image optimization
- [x] Markdown support
- [x] i18n routing and locale-aware client navigation
- [x] API routes (serverless functions)
- [x] Server-side rendering on request

---

## Philosophy

SSX embraces the philosophy of [@inglorious/web](https://www.npmjs.com/package/@inglorious/web):

- **Simplicity over cleverness** - Obvious beats clever
- **Convention over configuration** - Sensible defaults
- **Predictability over magic** - Explicit is better than implicit
- **Standards over abstractions** - Use the platform

Rendering on the server should be simple, at build time or on request. SSX makes it simple.

---

## Contributing

Contributions are welcome! Please read our [Contributing Guidelines](../../CONTRIBUTING.md) first.

---

## License

**MIT License** - Free and open source

Created by [Matteo Antony Mistretta](https://github.com/IngloriousCoderz)

---

## Related Packages

- [@inglorious/web](https://www.npmjs.com/package/@inglorious/web) - Entity-based web framework
- [@inglorious/store](https://www.npmjs.com/package/@inglorious/store) - State management
- [@inglorious/engine](https://www.npmjs.com/package/@inglorious/engine) - Game engine

---

## Support

- 📖 [Documentation](https://inglorious.dev/ssx)
- 💬 [Discord Community](https://discord.gg/Byx85t2eFp)
- 🐛 [Issue Tracker](https://github.com/IngloriousCoderz/inglorious-forge/issues)
- 📧 [Email Support](mailto:antony.mistretta@gmail.com)

---

**Build static sites the Inglorious way. Simple. Predictable. Fast.** 🚀
