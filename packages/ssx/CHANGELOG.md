# @inglorious/ssx

## 2.8.2

### Patch Changes

- `escapeHTML` in `@inglorious/utils/data-structures/string.js`, which SSX now uses for its pages
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.36.0
  - @inglorious/utils@5.15.0
  - @inglorious/store@12.11.1

## 2.8.1

### Patch Changes

- Fix the `Request` that `ssx dev`, `ssx serve` and `ssx ssr` give to pages and API routes: a POST, PUT, PATCH or DELETE with a body no longer fails with "duplex option is required when sending a body"

## 2.8.0

### Minor Changes

- Link each localized page's versions in the other locales with `<link rel="alternate" hreflang>`, and `x-default` for the default locale, with full URLs from `sitemap.hostname`. Turn them off with `i18n.alternates: false`
- Add `i18n.localeDetection`: pages move to the visitor's locale before they show, the one they chose or else the browser's. Without a choice, only pages in the default locale move, so links to a locale and crawlers keep reaching every locale. Navigating to another locale saves the choice, and `saveLocale` from `@inglorious/ssx/client` saves one made in place
- Add `trailingSlash`: the URLs SSX writes (sitemap, RSS links, `hreflang` alternates, locale detection) end pages' paths in a slash, as hosts that serve each page from its folder answer them without a redirect. RSS guids stay as they were

## 2.7.0

### Minor Changes

- Add `ssx cards`, which renders the social cards of `src/social-cards.js` to PNG with headless Chrome

### Patch Changes

- Don't open Vite's WebSocket server during `ssx build`, which failed when a dev server held its port
- Updated dependencies
  - @inglorious/web@6.34.1

## 2.6.1

### Patch Changes

- The generated app imports `@inglorious/web/rendering/hydrate`, the new subpath of `@inglorious/web` 6.34.0.

## 2.6.0

### Minor Changes

- `@inglorious/store` is now a peer dependency, as it already is for web, react-store, server and ui. List it in your own `package.json` (`pnpm add @inglorious/store`): the game or site and the framework then share one copy of the store, and importing `fsm`, `scenes` or `patch` from `@inglorious/store` works under pnpm's strict `node_modules`. npm and pnpm install missing peers on their own, so existing projects keep working.

## 2.5.3

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/store@12.9.3
  - @inglorious/utils@5.4.3
  - @inglorious/web@6.31.5

## 2.5.2

### Patch Changes

- Run `hooks.beforeBuild` and `hooks.afterBuild`, and give pages without a `changefreq` or `priority` the sitemap's `defaults`. `SiteConfig` types the options SSX reads (`dir`, `head`, `prescripts`, `layout`, `i18n`, `incremental`), the pages `sitemap.filter` and `rss.filter` receive, and the build's result, and drops `basePath` and `router`, which nothing read
- Updated dependencies
- Updated dependencies
  - @inglorious/utils@5.4.2
  - @inglorious/store@12.9.2
  - @inglorious/web@6.31.4

## 2.5.1

### Patch Changes

- The stylesheets `ssx dev` and `ssx ssr` link stay in the page, tagged with their Vite module id, instead of being removed after hydration. Vite's client no longer injects the same styles a second time, so fonts aren't declared twice (which made text flicker once more after hydration), and edits still update the page through Vite's link hot update.

## 2.5.0

### Minor Changes

- `ssx dev` and `ssx ssr` link the CSS each page imports in the HTML they serve, as `ssx build` does, so pages are styled before their JavaScript runs in development too. The links come from Vite's module graph and are removed once the page hydrates, leaving Vite's client to keep the styles current as they are edited.

## 2.4.0

### Minor Changes

- `ssx build` links the CSS each page imports in that page's HTML: CSS modules, a component's `style.css`, a package's stylesheet. Pages are styled before any JavaScript runs, and CSS imported by the store's types (which nothing loaded before) arrives too.

### Patch Changes

- The page title, meta contents and other attributes in the generated `<head>` are escaped, so a `&`, `<` or quote in a page's metadata no longer breaks the HTML. Metadata is plain text, as the client already treated it on navigation: sites that escaped it themselves should stop, or titles show `&amp;` after a client-side navigation. `head` stays raw HTML.
- `ssx serve -p <port>` listens on that port, and `ssx ssr` without `-p` uses the config's `vite.server.port` instead of always 3000. The port comes from the command line, then `vite.server.port`, then 3000, for `dev`, `serve` and `ssr` alike.
- Updated dependencies
  - @inglorious/utils@5.4.1
  - @inglorious/store@12.9.1
  - @inglorious/web@6.31.1

## 2.3.2

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/store@12.1.1
  - @inglorious/web@6.10.2

## 2.3.1

### Patch Changes

- Document starting `@inglorious/i18n` in the language the server rendered, with its `isServerRendered` option.
- Updated dependencies
  - @inglorious/web@6.10.1

## 2.3.0

### Minor Changes

- Keep the document in step with the current page during client-side navigation: apply the page's `title`, `meta`, `lang` and `dir` merged over the site defaults, and announce the page title once any data it depends on has arrived. The client runtime is now a single `@inglorious/ssx/client` export, replacing `@inglorious/ssx/i18n`.

  Set `<html lang>` from the page's locale on internationalized sites, and `<html dir>` from the language, so right-to-left languages are laid out right to left; custom layouts receive `dir`. Apply the site's `lang` and `charset`, which pages without their own were ignoring in favour of `en` and `UTF-8`.

  On internationalized sites, an `@inglorious/i18n` entity named `i18n` follows the locale of the URL on every navigation, and the generated client no longer creates an `i18n` entity of its own.

  With an `@inglorious/i18n` entity named `i18n`, each page is translated in its own locale: SSX loads the page's catalogue before `load` and the render, on the server and before the client hydrates, so the first client render matches the server's.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.1.0
  - @inglorious/web@6.10.0

## 2.2.0

### Minor Changes

- Server-rendered pages get more of the request. A dynamic route that exports `ssr` needs no `staticPaths`: any path its pattern matches is rendered, with `page.params` read from the URL, so `src/pages/orders/_id.js` answers every order, including ones added after the server started. `load` also gets `page.request`, a Web Fetch API `Request` like the one API routes get, to read headers and cookies from. Both work with `ssx ssr` and `ssx dev`, and the page hydrates in the browser as before.

### Patch Changes

- The SSR server can be started from code, as the dev and production servers can: `import { ssr } from "@inglorious/ssx/ssr"`. The README describes server-side rendering on request as a rendering mode of its own, beside static generation, with which command serves which kind of site.
- Updated dependencies
  - @inglorious/web@6.9.1

## 2.1.20

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.9.0

## 2.1.19

### Patch Changes

- Source files read top-down: the functions a module exports come first, and the helpers they use are defined below them. Modules import other files of their own package by relative path rather than by the package's name. Behaviour is unchanged.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0
  - @inglorious/web@6.8.1

## 2.1.18

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.8.0

## 2.1.17

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.7.2
  - @inglorious/store@11.3.0

## 2.1.16

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.2.0
  - @inglorious/web@6.7.1

## 2.1.15

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/web@6.7.0
  - @inglorious/store@11.1.0

## 2.1.14

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.5
  - @inglorious/web@6.6.2
  - @inglorious/utils@5.0.0

## 2.1.13

### Patch Changes

- - A TypeScript `src/site.config.ts` is found and loaded, through Vite, so it can import other TypeScript modules. Before, only the project root was checked for it while the config is loaded from `src/`.
  - A missing config falls back to the defaults instead of failing, and an error inside the config is reported instead of being taken for a missing file.
  - `ssx dev --port` is honored, and overrides the config's port.
  - The first build no longer warns that it failed to run the dependency scan.
  - Pages no longer render an empty `<link rel="icon">` when no favicon is configured.
  - Update Vite to 8.3, KaTeX to 0.19, Mermaid to 12 and markdown-it to 15.0.3.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/store@11.0.4
  - @inglorious/web@6.6.1

## 2.1.12

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.6.0

## 2.1.11

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/store@11.0.3
  - @inglorious/web@6.5.2

## 2.1.10

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.5.1

## 2.1.9

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.5.0

## 2.1.8

### Patch Changes

- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/store@11.0.2
  - @inglorious/web@6.4.2

## 2.1.7

### Patch Changes

- Fix duplicate <head> on SSX default layout

## 2.1.6

### Patch Changes

- Implement true incremental SSX builds

## 2.1.5

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.1
  - @inglorious/web@6.4.1

## 2.1.4

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.4.0

## 2.1.3

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.3.0

## 2.1.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.2.0

## 2.1.1

### Patch Changes

- Improve SSR performance

## 2.1.0

### Minor Changes

- d38c82e: Add SSR support to Inglorious SSX

## 2.0.6

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.2

## 2.0.5

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.1

## 2.0.4

### Patch Changes

- Updated dependencies
  - @inglorious/web@6.1.0

## 2.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.0
  - @inglorious/web@6.0.0

## 2.0.2

### Patch Changes

- Fix Markdown pages being exported as default
- Updated dependencies
  - @inglorious/web@5.0.2

## 2.0.1

### Patch Changes

- Fix Markdown hydration in SSX apps
- Updated dependencies
  - @inglorious/web@5.0.1

## 2.0.0

### Major Changes

- Use PascalCase for type names

### Patch Changes

- Updated dependencies
  - @inglorious/web@5.0.0
  - @inglorious/utils@3.8.0

## 1.11.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.5.1
  - @inglorious/logo@2.1.2

## 1.11.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.5.0
  - @inglorious/logo@2.1.1

## 1.11.0

### Minor Changes

- Allow pre-scripts in SSX

## 1.10.1

### Patch Changes

- Fix OpenGraph metatag generation in SSX

## 1.10.0

### Minor Changes

- Allow for custom types and entities in SSX

### Patch Changes

- Updated dependencies
  - @inglorious/logo@2.1.0

## 1.9.0

### Minor Changes

- Support web component hydration in SSX

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.4.0

## 1.8.0

### Minor Changes

- Add serverless functions

## 1.7.1

### Patch Changes

- Fix current post hydration in SSX

## 1.7.0

### Minor Changes

- Add i18n to SSX

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.3.0

## 1.6.5

### Patch Changes

- @inglorious/web@4.2.5

## 1.6.4

### Patch Changes

- @inglorious/web@4.2.4

## 1.6.3

### Patch Changes

- Auto-update once after store initialization
  - @inglorious/web@4.2.3

## 1.6.2

### Patch Changes

- Initialize state directly instead of notifying events
  - @inglorious/web@4.2.2

## 1.6.1

### Patch Changes

- Remove remaining occurrences of allowType
- Updated dependencies
  - @inglorious/web@4.2.1

## 1.6.0

### Minor Changes

- Remove allowTypes flag in favor of entity auto-creation

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.2.0

## 1.5.13

### Patch Changes

- @inglorious/web@4.1.6

## 1.5.12

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.1.5

## 1.5.11

### Patch Changes

- Decrease bundles size
  - @inglorious/web@4.1.4

## 1.5.10

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.1.3

## 1.5.9

### Patch Changes

- @inglorious/web@4.1.2

## 1.5.8

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.1.1

## 1.5.7

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.1.0

## 1.5.6

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.11

## 1.5.5

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.10

## 1.5.4

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.9

## 1.5.3

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.8

## 1.5.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.7

## 1.5.1

### Patch Changes

- Fix hot module reloading in SSX

## 1.5.0

### Minor Changes

- Add favicon to SSX

## 1.4.4

### Patch Changes

- Update docs with web components info
- Updated dependencies
  - @inglorious/web@4.0.6

## 1.4.3

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/web@4.0.5

## 1.4.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.4

## 1.4.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.3

## 1.4.0

### Minor Changes

- Support Markdown pages in SSX
- 7b3933d: Support Markdown pages in SSX

## 1.3.6

### Patch Changes

- Fix SSX typedefs export

## 1.3.5

### Patch Changes

- Fix SSX site config type import

## 1.3.4

### Patch Changes

- Test and fix SSX config file retrieval

## 1.3.3

### Patch Changes

- Fix SSX config file retrieval

## 1.3.2

### Patch Changes

- Fix TS support in SSX and upgrade Storybook

## 1.3.1

### Patch Changes

- Add SSX templates to create-app
- Updated dependencies
  - @inglorious/web@4.0.2

## 1.3.0

### Minor Changes

- Optimize images built with SSX

## 1.2.0

### Minor Changes

- Add TS support in SSX

## 1.1.1

### Patch Changes

- Improve docs, test, robustness of SSX

## 1.1.0

### Minor Changes

- Support incremental builds and organize metadata

## 1.0.0

### Major Changes

- Provide docs for SSX

## 0.4.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.1

## 0.4.0

### Minor Changes

- Consolidate route config and type changing

### Patch Changes

- Updated dependencies
  - @inglorious/web@4.0.0

## 0.3.0

### Minor Changes

- Add SSX dev server

## 0.2.3

### Patch Changes

- Updated dependencies
  - @inglorious/web@3.0.1

## 0.2.2

### Patch Changes

- Enable tree-shaking
- Updated dependencies
  - @inglorious/web@3.0.0

## 0.2.1

### Patch Changes

- Minify template literals for better client-side performance

## 0.2.0

### Minor Changes

- Add server-side router

## 0.1.4

### Patch Changes

- Notify lifecycle events as targeted
- Updated dependencies
  - @inglorious/web@2.6.1

## 0.1.3

### Patch Changes

- Updated dependencies
  - @inglorious/web@2.6.0

## 0.1.2

### Patch Changes

- Updated dependencies
  - @inglorious/web@2.5.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @inglorious/web@2.4.0
