---
title: "Getting Started"
description: "Create, run and build an SSX site."
---

# Getting Started

The quickest start is the scaffolder, which sets up a site with pages, a config and the scripts below.

## Quick Start

### Installation

```bash
pnpm add @inglorious/ssx @inglorious/web
```

### Agent skills

Using a coding agent, such as Claude Code, Codex, Cursor or Gemini? Teach it SSX's API and conventions:

```bash
pnpm dlx skills add https://inglorious.dev --skill ssx web web-best-practices
```

See [all the skills](https://inglorious.dev/create-app/features/skills.html).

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
│   └── store/          # Store configuration
│       ├── entities.js     # Entity definitions
│       └── types.js        # Custom entity types (optional)
├── dist/               # Build output
├── package.json
└── site.config.js      # Site configuration
```

`@/` points to `src/`: import from outside a file's folder with `@/` (`@/store/entities.js`), and from its own folder or below with `./`.
