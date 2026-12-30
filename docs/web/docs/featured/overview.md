---
title: Components Overview
description: Introduction to built-in components and integration options
---

# Components Overview

Inglorious Web comes with several built-in, entity-based components for common UI patterns. Each is fully customizable and testable.

## Philosophy

Unlike framework components that hide internals and force props, Inglorious Web components are **entity types with customizable behavior**.

This means:

- **Transparent** — You can see exactly how they work
- **Customizable** — Override any method or behavior
- **Composable** — Mix with other types through type composition
- **Testable** — Test with simple `trigger()` calls, no special setup

# Built-in Types

### Form

Declarative form state management with validation.

- Field state tracking (value, error, touched)
- Array field support (add/remove/reorder)
- Sync and async validation
- Form-level submission handling

**[Learn more →](./form.md)**

### Router

Client-side routing that integrates directly with your store.

- Path-based routing, with params and query
- The URL in the router entity
- Lazy-loadable routes
- Type composition for route guards (auth, permissions)

**[Learn more →](./router.md)**

### Device

What the phone or browser can sense or do, through web APIs, and Capacitor plugins in a native app.

- Sensors: Compass, Geolocation, ElementSize, MediaQuery, NetworkStatus, PageVisibility and [Keyboard](./keyboard.md)
- [AudioPlayer](./audio-player.md), [Share](./share.md), [Haptics](./haptics.md), [Local Notifications](./local-notifications.md), [Biometrics](./biometrics.md) and [Storage](./storage.md)
- Entity types, with serializable state and listeners kept outside entities

**[Learn more →](./device.md)**

### Clock

The time in the store, for deadlines, countdowns and relative times.

- A tick at the interval you choose
- A broadcast any type can react to

**[Learn more →](./clock.md)**

### Sign-in

The type behind a sign-in screen, for any backend through an adapter.

- Passwords, codes by email, password reset
- Account erasure, as the app stores require
- `signedIn` after every sign-in, with whether the account is new

**[Learn more →](./sign-in.md)**

### Native App and PWA

What a Capacitor app or an installed PWA needs, each doing nothing where it doesn't apply.

- [PWA Updates](./pwa-updates.md), [Native App Updates](./native-updates.md) and [Live Updates](./live-updates.md)
- [App Links](./app-links.md), [Back Button](./back-button.md) and [System Bars](./system-bars.md)

## UI Components

For ready-made UI components (controls, data display, navigation, feedback, layout, surfaces), use the **[Inglorious UI](https://inglorious.dev/ui)** design system. It follows the same entity/type pattern, so you can still override `render()` and `renderItem()` when you need custom behavior.

### Customizing Components

Override any method:

```javascript
import { Form } from "@inglorious/web/form"

const CustomForm = {
  ...Form,

  // The app's own submission
  submit(entity, payload, api) {
    api.notify(`#${entity.id}:save`, { ...entity.values })
  },

  // Its own rendering
  render(entity, api) {
    // Custom form layout
  },
}
```

### Composing with Behaviors

Add logging, analytics, or guards:

```javascript
const logging = (type) => ({
  fieldChange(entity, payload, api) {
    console.log("Field changed:", payload)
    type.fieldChange?.(entity, payload, api)
  },
})

const types = {
  Form: [Form, logging],
}
```

## When to Use Built-in Components

✅ **Use them if:**

- You need that specific functionality (form, router, etc.)
- You want store-integrated, predictable behavior
- You want simple, pure-function testing
- You want to avoid external dependencies

❌ **Consider alternatives if:**

- You need a component that neither this package nor Inglorious UI has, such as a calendar: integrate a JavaScript library or a Web Component
- You need framework-agnostic components

## Integration with Third-Party UI

Inglorious Web plays nicely with:

- **Web Components** — Shoelace, Material Web Components, etc.
- **Design Systems** — Any CSS framework
- **Specialized Libraries** — Any library that mounts on a DOM element, such as [maps](./maps.md) and [rich text editors](./rich-text-editor.md)
- **Data Grids** — AG Grid can be integrated directly (no adapter required)

**[Learn more →](./web-components.md)**
**[AG Grid recipe (no adapter) →](./ag-grid-no-adapter.md)**

## Ecosystem Packages

The Inglorious ecosystem also includes:

- **Inglorious Motion** — animation primitives for Inglorious Web entities  
  Docs: [https://inglorious.dev/motion/](https://inglorious.dev/motion/)
- **Inglorious Charts** — declarative chart types and chart composition helpers  
  Docs: [https://inglorious.dev/charts/](https://inglorious.dev/charts/)

## Advanced Customization

All built-in components use type composition. This means you can:

1. **Extend them** — Add your own event handlers
2. **Compose them** — Mix with guard behaviors
3. **Override them** — Replace any method completely
4. **Test them** — With simple `trigger()` calls

## Testing Components

Testing is straightforward with `trigger()`:

```javascript
import { Form } from "@inglorious/web/form"
import { trigger } from "@inglorious/web/test"

test("form sets field value", () => {
  const { entity } = trigger(
    { type: "Form", initialValues: { name: "" }, values: { name: "" } },
    Form.fieldChange,
    { path: "name", value: "Alice" },
  )

  expect(entity.values.name).toBe("Alice")
})
```

## Component-Specific Features

Each component has unique features. Dive into the specific docs:

- **[Router](./router.md)** — URL routing with guards
- **[Form](./form.md)** — Validation, array fields, submission
- **[UI Components](./ui.md)** — Ready-made UI components ([Inglorious UI](https://inglorious.dev/ui))

## Next Steps

- Pick a component and read its documentation
- Explore integration options: [JSX](./jsx.md), [Vue Templates](./vue-templates.md), [Web Components](./web-components.md)
- Build something! 🚀
