---
name: server
description: "@inglorious/server, a multiplayer WebSocket server with an authoritative store per room, player identity and reconnection, and the client multiplayer middleware."
---

# @inglorious/server

Server 21.1+ pairs with `@inglorious/store` 12.10+ and `@inglorious/engine` 24.17.1+. Node 26+. A library: importing it starts nothing.

```javascript
import { createServer } from "@inglorious/server";

createServer({
  game, // { types, entities, systems } or (room) => config
  server: httpServer, // optional: attach to your own, to serve the build on the same port
  path: "/ws",
  acceptedEvents: ["cardPlay"], // set it: the default accepts any client event but the reserved
  maxPlayers: 8,
  rooms: true,
});
// or: const port = await createServer({ game }).listen(3000)
```

How it works: one store per room (`""` without rooms), ticked at `fps` (60) with `notify("update", dt)`, as the engine does. A connecting client gets `stateInit` (whole state, its `playerId`, a secret token, its room). Each accepted client event is stamped with the sender, dispatched into the room's store and relayed to the other clients. Events notified by handlers are never relayed, because every store makes them itself. Keep handlers deterministic (seeded RNG in state), or set `snapshotSeconds` to resend the whole state as `stateSync`.

- **Sender**: `playerId` goes into the payload, overwriting what the client put there, but only when the payload is a plain object or missing. Send `{ cell: 4 }`, not `4`, if the handler needs the sender. The client middleware stamps its own events the same way (`stampSender` in `@inglorious/store/client/sender.js`).
- **Events**: `playerJoin`/`playerLeave` `{ playerId }` from the server to everyone on connect/reconnect and on close. Locally, from the middleware: `sessionStart` `{ playerId, room }` and `sessionEnd` `{ reason: "full" | "replaced" | "roomMissing" }`. Clients can never send `playerJoin`, `playerLeave`, `stateInit`, `stateSync`, `update`, `create` or `destroy`.
- **Reconnect**: the token is kept in `sessionStorage` (one player per tab, survives reload) and sent back on reconnect. Within `reserveSeconds` (60), the player gets the same slot and `playerId`, and `playerJoin` comes again. A newer socket replaces the older one (close 4002). The game decides when an absent player is gone.
- **Rooms**: `rooms: true | { idleSeconds, codeLength }`. No `room` from the client means a new 4-letter code; an unknown code closes the socket with 4004. Each room gets its own copy of `game`. Empty rooms are dropped after `idleSeconds` (600).
- **Limits**: `maxPlayers` (per room, reserved slots count; 4001), `maxPayloadBytes` (16384; 1009), `rate` `{ perSecond: 30, burst: 60, graceSeconds: 5 }` (drops excess, closes with 4008 if the excess lasts), `heartbeatSeconds` (25), a socket that stops reading is cut. `logger` defaults to `console`.
- Returns `{ httpServer, rooms, listen(port), close() }`. `rooms.get(code).store` for tests.
- CLI for a quick try: `npx inglorious-server ./game.js` (path relative to the working directory, `PORT` env, accepts all non-reserved events).

## Client middleware

```javascript
import { multiplayerMiddleware } from "@inglorious/store/client/multiplayer-middleware.js";

const store = createStore({
  types,
  entities,
  middlewares: [multiplayerMiddleware({ serverUrl: "ws://localhost:3000", whitelist: ["cardPlay"] })],
});
```

In the engine it's `entities.game.multiplayer` with the same options. The engine adds its core events to `blacklist`.

| Option | Default | |
| --- | --- | --- |
| `serverUrl` | `ws(s)://<hostname>:3000` | `wss:` on an `https:` page |
| `room` | stored room, else a new one | |
| `reconnectionDelay` | `1000` | first backoff ceiling, ms; doubles, full jitter |
| `maxReconnectionDelay` | `30000` | ms |
| `storage` | `sessionStorage` | where the token is kept; `null` keeps nothing (bots, tests) |
| `blacklist` | `[]` | never sent |
| `whitelist` | `[]` | if non-empty, only these sent |
| `filter` | `null` | `(event) => boolean` |

- Filters combine with AND. Blacklist high-frequency local events.
- The socket opens on the first event that passes; earlier events queue.
- Server events carry `fromServer` and are not sent back. `stateInit`/`stateSync` are merged into local state.
- Payloads must be serializable.
