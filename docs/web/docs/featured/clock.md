---
title: Clock
description: Keep the time in the store and react to it with the Clock type, for deadlines, countdowns and relative times
---

# Clock

`Clock` keeps the time in the store, for what changes as it passes even though nobody acts: a deadline, a countdown, "5 minutes ago".

## Usage

```javascript
import { createStore } from "@inglorious/store"
import { Clock } from "@inglorious/web/clock"

const store = createStore({
  types: { Clock },
  entities: { clock: { type: "Clock", intervalMs: 15_000 } },
})
```

The entity keeps:

- `now`: the time at the last tick, in milliseconds
- `intervalMs`: the time between ticks, a second by default

Read `now` where you render, instead of calling `Date.now()`:

```javascript
const { now } = api.getEntity("clock")
return html`${now < deadline ? "Open" : "Closed"}`
```

Every tick renders the app, so pick the longest interval that is precise enough.

## Reacting to a tick

Each tick is a broadcast, `clockTick`, with the time as its payload. Any type can handle it, such as a page that loads again when a deadline passes:

```javascript
const Auction = {
  clockTick(entity, now, api) {
    if (entity.status === "open" && now >= entity.closesAt) {
      api.notify(`#${entity.id}:load`)
    }
  },
}
```

Since every type hears it, one clock per app is enough.

The timer starts in `create` and stops in `destroy`. On a server, `now` is set and nothing ticks.

## Learn more

- [Inglorious Web overview](./overview.md)
