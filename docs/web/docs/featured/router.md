---
title: Router Component
description: Client-side routing with dynamic routes, guards, and lazy loading
---

# Router

Client-side routing integrated directly into your store. Routes are entities with navigation state.

## Setup

```javascript
import { createStore } from "@inglorious/store"
import { Router, setRoutes } from "@inglorious/web/router"

const types = {
  Router,
  HomePage: { render: () => html`<h1>Home</h1>` },
  AboutPage: { render: () => html`<h1>About</h1>` },
  NotFoundPage: { render: () => html`<h1>404</h1>` },
}

const entities = {
  router: { type: "Router" },
  homePage: { type: "HomePage" },
  aboutPage: { type: "AboutPage" },
  notFoundPage: { type: "NotFoundPage" },
}

const store = createStore({ types, entities })

// Register routes
setRoutes({
  "/": "homePage",
  "/about": "aboutPage",
  "*": "notFoundPage",
})
```

## Rendering Routes

```javascript
const renderApp = (api) => {
  const { route } = api.getEntity("router")

  return html`
    <nav><a href="/">Home</a> | <a href="/about">About</a></nav>
    <main>${route ? api.render(route) : ""}</main>
  `
}

mount(store, renderApp, document.getElementById("root"))
```

## Links

The router handles clicks on plain `<a href>` links to the same origin, so they navigate without reloading the page. It leaves a link to the browser when it has `target="_blank"`, `rel="external"`, `data-external` or `download`, or points to another protocol such as `mailto:`. A link to a section of the page shown, such as `#contacts`, is left to the browser too, which scrolls to it.

A link with `data-is-focus-kept` navigates with `state: { isFocusKept: true }`, which tells [accessible navigation](#accessible-navigation) to leave focus where it is.

## Accessible Navigation

A full page load tells screen readers that a new page has opened, and starts keyboard navigation from the top of it. A client-side navigation does neither on its own: the content changes silently, and focus stays on a link that may no longer exist. In an app with the `Router` type, `mount` restores both, with nothing to set up. After each navigation to a new path, once the new page has rendered:

- **The page is announced** through a visually hidden `aria-live` region: the document title, or the first `<h1>` when there is none, or the path.
- **Focus moves to the top of the document**, so the next Tab starts from the beginning of the new page. An element with `autofocus` on the new page gets the focus instead.

Changes to the query string alone are not navigations to a new page, so they are neither announced nor move focus.

Links that change part of the page rather than the whole of it, such as tabs or filters with their own URL, can keep focus where it is. The page is still announced:

```javascript
html`<a href="/products?view=grid" data-is-focus-kept>Grid</a>`

// Or from code
api.notify("navigate", {
  to: "/products?view=grid",
  state: { isFocusKept: true },
})
```

The state belongs to that history entry, so focus is also kept when the visitor comes back to it with the back and forward buttons.

If the page title is set later than the first render, for example from data fetched after navigating, pass `getPageName` to `mount`. It returns the name to announce, or `null` to be asked again after the next render. [SSX](../advanced/ssx.md) does this with the titles in page metadata:

```javascript
mount(store, renderApp, root, {
  getPageName: () => store.getEntity("post").title ?? null,
})
```

An app that handles all of this itself can turn it off with `hasAccessibleNavigation: false`.

## Dynamic Routes

```javascript
setRoutes({
  "/": "homePage",
  "/user/:id": "userPage",
  "/post/:id/edit": "editPostPage",
  "*": "notFoundPage",
})

// Access route params
const UserPage = {
  render(entity, api) {
    const { params } = api.getEntity("router")
    return html`<h1>User ${params.id}</h1>`
  },
}
```

A trailing slash makes no difference: `/user/42/` matches `/user/:id` just like `/user/42`, as static hosts serve a page built as `user/42/index.html` at both. The hash plays no part in the match either.

## Programmatic Navigation

```javascript
// Navigate to a route
api.notify("navigate", "/about")

// With options
api.notify("navigate", {
  to: "/user/123",
  replace: true, // Replace instead of push
  force: true, // Force even if path is the same
  state: { isFocusKept: true }, // Stored in the history entry
})

// Navigate back
api.notify("navigate", -1)
```

## Page Entities

Every entity hears `routeChange` after each navigation, so a page can load its data when it opens and drop it when it closes. `pageRouteChange({ select, open, close })` writes that handler: `open` runs when the route resolved to the entity, with what `select` picks from the route, and `close` when it resolved to another one. Each is optional.

```javascript
import { pageRouteChange } from "@inglorious/web/router"

export const EventPage = {
  routeChange: pageRouteChange({
    select: (payload) => payload.params.eventId,
    open: (entity, eventId, api) => api.notify(`#${entity.id}:fetch`, eventId),
    close: (entity) => {
      entity.event = null
    },
  }),
}
```

It reads the route from the payload rather than from the router entity, which during `routeChange` still names the route being left.

## Route Guards

Use type composition for authentication and authorization:

```javascript
const Session = {
  signIn(entity, user, api) {
    entity.user = user
    api.notify("sessionChange", user)
  },
  signOut(entity, _, api) {
    entity.user = null
    api.notify("sessionChange", null)
  },
}

const requireAuth = (type) => ({
  routeChange(entity, payload, api) {
    if (payload.route !== entity.id) return

    if (!api.getEntity("session").user) {
      api.notify("navigate", { to: "/login", replace: true })
      return
    }

    type.routeChange?.(entity, payload, api)
  },
})

const requireAdmin = (type) => ({
  routeChange(entity, payload, api) {
    if (payload.route !== entity.id) return

    if (api.getEntity("session").user?.role !== "admin") {
      api.notify("navigate", { to: "/unauthorized", replace: true })
      return
    }

    type.routeChange?.(entity, payload, api)
  },
})

// Protect routes
const types = {
  AdminPage: [AdminPageBase, requireAuth, requireAdmin],
  ProfilePage: [ProfilePageBase, requireAuth],
}
```

A guard reads the session with `api.getEntity`: a sign-in earlier in the same chain of events (sign in, then navigate) is already there, since each event reads what the previous one changed. The last behavior in the list runs first, so `requireAdmin` checks before `requireAuth`, and the page's own `routeChange` runs only when both let it through.

To bring the visitor back after signing in, pass where they were going in the login URL, and read it back with `safePath`. It returns the path only if it stays on the site, so a crafted link like `/login?from=//evil.com` cannot send a freshly signed-in user elsewhere:

```javascript
import { safePath } from "@inglorious/web/router"

api.notify("navigate", `/login?from=${encodeURIComponent(payload.path)}`)

// After signing in
const { query } = api.getEntity("router")
api.notify("navigate", safePath(query.from) ?? "/")
```

A new account that goes through onboarding first has to carry `from` along, `/onboarding?from=...`, and leave onboarding the same way: otherwise whoever signs up from a shared link lands on the home page instead of what they opened.

## Lazy Loading Routes

```javascript
setRoutes({
  "/": "homePage",
  "/admin": () => import("./pages/admin.js"), // Lazy load
  "*": "notFoundPage",
})
```

The router registers every export of the module that an entity is of, such as a page's grid and form, and those entities get their `create` once their type arrives. The route goes to the default export, or else to the first export that renders. Navigating elsewhere while a route loads wins over the load.

The router keeps its route table in the module, shared by every store on the page, and its entity holds `route`, `path`, `params`, `query`, `hash` and `isLoading`.
