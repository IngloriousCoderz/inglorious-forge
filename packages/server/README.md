# Inglorious Server

A multiplayer server for games and apps built on [`@inglorious/store`](https://www.npmjs.com/package/@inglorious/store) and the [Inglorious Engine](https://inglorious.dev/engine/). Each room has an authoritative store that ticks like the engine. Clients send it events, and the server stamps each event with its sender and relays it to the other players.

- **A library.** Importing it does nothing. Attach it to your own HTTP server to serve your build and the WebSocket from the same port, or let it make one.
- **Player identity.** Every event a client sends carries the sender's `playerId`, which the server stamps itself, so a client can't speak for another. Players join and leave as store events (`playerJoin`, `playerLeave`).
- **Reconnection.** A client that drops comes back as the same player. If the same player connects again, the newer socket replaces the older one.
- **Safe defaults.** You choose which events clients may send, and the server never accepts its own events from a client. There are limits on message size and rate and on players per room, and a heartbeat cuts dead connections.
- **Rooms.** Optionally, one store per room code. Empty rooms are dropped after a while.

Works with `@inglorious/store` 12.10+ and `@inglorious/engine` 24.17.1+ (their `multiplayer` client). Node 26+.

## Install

```sh
pnpm add @inglorious/server @inglorious/store @inglorious/utils
```

## Use

A game config is the one you give the store or the engine: `types`, `entities`, `systems`. The server ticks it at `fps`, notifying `update` with the seconds passed, as the engine does.

```javascript
// server.js
import http from "node:http"

import { createServer } from "@inglorious/server"
import sirv from "sirv" // or any static file handler

import game from "./src/game.js"

const httpServer = http.createServer(sirv("dist", { single: true }))

createServer({
  game,
  server: httpServer,
  path: "/ws",
  acceptedEvents: ["cardPlay", "chatSend"],
  maxPlayers: 8,
  rooms: true,
})

httpServer.listen(process.env.PORT ?? 3000)
```

Without `server`, it makes its own: `const port = await createServer({ game }).listen(3000)`.

The client is the store's multiplayer middleware. In an engine game it's the `multiplayer` option of the `game` entity:

```javascript
game: {
  type: "Game",
  multiplayer: {
    serverUrl: `wss://${location.host}/ws`,
    whitelist: ["cardPlay", "chatSend"],
  },
}
```

### Who did what

Handlers see only the payload, so the sender goes there. Every event a client sends arrives with `playerId` in its payload. The server overwrites any `playerId` the client put there. The client stamps its own events the same way, so every store applies the same payload. Only payloads that are plain objects, or missing, are stamped: send `{ cell: 4 }` rather than `4` if you need to know who sent it.

```javascript
const Board = {
  sessionStart(board, { playerId }) {
    board.me = playerId // this client's player
  },
  playerJoin(board, { playerId }) {
    board.players[playerId] = { isOnline: true }
  },
  playerLeave(board, { playerId }) {
    board.players[playerId].isOnline = false // they may come back
  },
  cardPlay(board, { card, playerId }) {
    if (board.turn !== playerId) return
    // ...
  },
}
```

### Events

| Event          | Sent by                                                                | Payload                                               |
| -------------- | ---------------------------------------------------------------------- | ----------------------------------------------------- |
| `playerJoin`   | the server, to everyone, when a player connects or comes back          | `{ playerId }`                                        |
| `playerLeave`  | the server, to everyone, when a player's connection closes             | `{ playerId }`                                        |
| `sessionStart` | the client middleware, locally, when the server has said who it is     | `{ playerId, room }`                                  |
| `sessionEnd`   | the client middleware, locally, when the server turns it away for good | `{ reason }`: `"full"`, `"replaced"`, `"roomMissing"` |

A player who leaves keeps their slot for `reserveSeconds`. If they reconnect within that time, `playerJoin` comes again with the same `playerId`. It's up to the game when to give up on an absent player.

### Rooms

With `rooms: true`, a client that asks for no room gets a new one with a 4-letter code (no I or O). A client asking for an existing code joins it, and a client asking for a code that doesn't exist is closed with `sessionEnd` `"roomMissing"`. Clients pass the code with the middleware's `room` option, and learn it from `sessionStart`. Every room starts from its own copy of `game`. For a different config per room, pass a function: `game: (room) => config`.

## Options

| Option             | Default                                         |                                                                                                                                                                   |
| ------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game`             | required                                        | Store config, or `(room) => config`                                                                                                                               |
| `server`           | its own                                         | An HTTP server to attach to                                                                                                                                       |
| `path`             | any                                             | Only upgrade requests on this path, such as `"/ws"`                                                                                                               |
| `acceptedEvents`   | all but the reserved                            | Event types clients may send, or `(event) => boolean`. `playerJoin`, `playerLeave`, `stateInit`, `stateSync`, `update`, `create` and `destroy` are never accepted |
| `maxPlayers`       | `Infinity`                                      | Per room, reserved slots included. Over it: close code 4001                                                                                                       |
| `maxPayloadBytes`  | `16384`                                         | Bigger messages close the socket (1009)                                                                                                                           |
| `rate`             | `{ perSecond: 30, burst: 60, graceSeconds: 5 }` | Token bucket per socket. Excess messages are dropped, and after `graceSeconds` of steady excess the socket is closed (4008)                                       |
| `reserveSeconds`   | `60`                                            | How long a disconnected player's slot waits                                                                                                                       |
| `heartbeatSeconds` | `25`                                            | Ping interval. A socket that misses a pong is cut                                                                                                                 |
| `rooms`            | `false`                                         | `true`, or `{ idleSeconds: 600, codeLength: 4 }`                                                                                                                  |
| `snapshotSeconds`  | `0`                                             | Send everyone the whole state this often, to undo drift. `0` never                                                                                                |
| `fps`              | `60`                                            | Server ticks per second. `0` never ticks                                                                                                                          |
| `logger`           | `console`                                       | Anything with `info`, `warn`, `error` (pino works)                                                                                                                |

`createServer` returns `{ httpServer, rooms, listen(port), close() }`. `rooms` maps each code to `{ code, store }`. Without rooms, the only room is `""`.

Without `acceptedEvents`, clients may send any event except the reserved ones, including `add` and `remove`. That's fine for a prototype among friends, but set the list before anyone else plays.

## How it stays in sync

Each client runs the same handlers on the same events, as in lockstep. When a client connects, it gets the whole state (`stateInit`). After that it gets the events other players send, plus `playerJoin`/`playerLeave`. Events that handlers notify are not relayed, because every store notifies them for itself. Anything random or time-based in a handler makes stores drift apart, so use a seeded random generator kept in the state. If drift can't be avoided, turn on `snapshotSeconds`.

## Command line

For a quick try with no server code:

```sh
npx inglorious-server ./src/game.js   # PORT=4000 to change the port
```

The game path is resolved against the folder you run it from. The CLI accepts every event except the reserved ones.

## Close codes

| Code | Meaning                                           | Client reconnects?                                                  |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------- |
| 4001 | Room full                                         | No (`sessionEnd` `"full"`)                                          |
| 4002 | Replaced by a newer connection of the same player | No (`sessionEnd` `"replaced"`)                                      |
| 4004 | Room doesn't exist                                | No (`sessionEnd` `"roomMissing"`, and the stored room is forgotten) |
| 4008 | Too many messages                                 | Yes, with backoff                                                   |
| 1009 | Message too big                                   | Yes, with backoff                                                   |
