---
name: server
description: "@inglorious/server, a multiplayer WebSocket server with an authoritative store per room (or a host relay for a projector with phones), player identity and reconnection, and the client multiplayer middleware."
---

# @inglorious/server

Server 21.1+ pairs with `@inglorious/store` 12.10+ and `@inglorious/engine` 24.17.1+; relay mode (21.2+) with store 12.11+ and engine 24.17.2+. Node 26+. A library: importing it starts nothing.

Use it whenever players or devices share state live: an online game, a room joined with a code, phones as controllers of a game on a projector (relay mode), a shared board in an app. The same types and entities run on the server and in each client, and the middleware keeps them in step, so there is no WebSocket code to write. Persistent data in a database belongs to [supabase](../supabase/SKILL.md) instead.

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

How it works: one store per room (`""` without rooms), ticked at `fps` (60) with `notify("update", dt)`, as the engine does. A connecting client gets `stateInit` (whole state, its `playerId`, a secret token, its room). Each accepted client event is stamped with the sender, dispatched into the room's store and relayed to the other clients. The client middleware sends every event passing its filters, those notified by handlers included, and every store runs its handlers on what it receives: whitelist the causes (`cardPlay`), not the events their handlers notify (`scoreChange`), or they apply twice. Keep handlers deterministic (seeded RNG in state), or set `snapshotSeconds` to resend the whole state as `stateSync`.

- **Sender**: `playerId` goes into the payload, overwriting what the client put there, but only when the payload is a plain object or missing. Send `{ cell: 4 }`, not `4`, if the handler needs the sender. The client middleware stamps its own events the same way (`stampSender` in `@inglorious/store/client/sender.js`). In the engine (24.18+), an entity with a `playerId` answers only that player's movement and `jump`.
- **Events**: `playerJoin`/`playerLeave` `{ playerId }` from the server to everyone on connect/reconnect and on close. Locally, from the middleware: `sessionStart` `{ playerId, room }` and `sessionEnd` `{ reason: "full" | "replaced" | "roomMissing" }`. Clients can never send `playerJoin`, `playerLeave`, `stateInit`, `stateSync`, `stateRequest`, `hostMissing`, `hostBack`, `update`, `create` or `destroy`.
- **Reconnect**: the token is kept in `sessionStorage` (one player per tab, survives reload) and sent back on reconnect. Within `reserveSeconds` (60), the player gets the same slot and `playerId`, and `playerJoin` comes again. A newer socket replaces the older one (close 4002). The game decides when an absent player is gone.
- **Rooms**: `rooms: true | { idleSeconds, codeLength }`. No `room` from the client means a new 4-letter code; an unknown code closes the socket with 4004. Each room gets its own copy of `game`. Empty rooms are dropped after `idleSeconds` (600).
- **Limits**: `maxPlayers` (per room, reserved slots count; 4001), `maxPayloadBytes` (16384; 1009), `rate` `{ perSecond: 30, burst: 60, graceSeconds: 5 }` (drops excess, closes with 4008 if the excess lasts), `heartbeatSeconds` (25), a socket that stops reading is cut. `logger` defaults to `console`.
- **Host relay** (projector + phones): `createServer({ mode: "relay", hostKey, ... })`, no `game`, no ticking. The projector's middleware has `role: "host", hostKey` and connects at once; its store is the authority. Players' accepted events go to the host alone, stamped, with `from`; the host middleware sends every event passing its filters to all players (a player's to all but the sender; `playerJoin`/`playerLeave` always), and answers the server's `stateRequest` with `stateSync` by itself, so a player gets identity in `stateInit` then the state from the host. Players get `hostMissing`/`hostBack`; a new host gets a `playerJoin` per connected player. Wrong key or not a relay: 4005, `sessionEnd` `"notHost"`; newer host replaces older: 4003. With rooms, only hosts open rooms (a player without a code: 4004), and a host can reopen its code. Host messages up to 1 MiB and 20× `rate`. The engine strips `hostKey` from the state; keep it out of the page's code (projector URL).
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
| `role` | `"player"` | `"host"` on a relay server |
| `hostKey` | | with `role: "host"` |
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
