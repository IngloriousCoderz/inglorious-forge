# Inglorious Server

A multiplayer server for games and apps built on [`@inglorious/store`](https://www.npmjs.com/package/@inglorious/store) and the [Inglorious Engine](https://inglorious.dev/engine/). Each room has an authoritative store that ticks like the engine. Clients send it events, and the server stamps each event with its sender and relays it to the other players.

- **A library.** Importing it does nothing. Attach it to your own HTTP server to serve your build and the WebSocket from the same port, or let it make one.
- **Player identity.** Every event a client sends carries the sender's `playerId`, which the server stamps itself, so a client can't speak for another. Players join and leave as store events (`playerJoin`, `playerLeave`).
- **Reconnection.** A client that drops comes back as the same player. If the same player connects again, the newer socket replaces the older one.
- **Safe defaults.** You choose which events clients may send, and the server never accepts its own events from a client. There are limits on message size and rate and on players per room, and a heartbeat cuts dead connections.
- **Rooms.** Optionally, one store per room code. Empty rooms are dropped after a while.
- **Host relay.** Optionally, a projector tab keeps the authoritative store instead, and the server only relays.

Works with `@inglorious/store` 12.10+ and `@inglorious/engine` 24.17.1+ (their `multiplayer` client); relay mode needs store 12.11+ and engine 24.17.2+. Node 26+.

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

| Event          | Sent by                                                                | Payload                                                            |
| -------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `playerJoin`   | the server, to everyone, when a player connects or comes back          | `{ playerId }`                                                     |
| `playerLeave`  | the server, to everyone, when a player's connection closes             | `{ playerId }`                                                     |
| `sessionStart` | the client middleware, locally, when the server has said who it is     | `{ playerId, room }`                                               |
| `sessionEnd`   | the client middleware, locally, when the server turns it away for good | `{ reason }`: `"full"`, `"replaced"`, `"roomMissing"`, `"notHost"` |
| `hostMissing`  | the server, to players in relay mode, when there is no host            | none                                                               |
| `hostBack`     | the server, to players in relay mode, when a host connects again       | none                                                               |

A player who leaves keeps their slot for `reserveSeconds`. If they reconnect within that time, `playerJoin` comes again with the same `playerId`. It's up to the game when to give up on an absent player.

### Rooms

With `rooms: true`, a client that asks for no room gets a new one with a 4-letter code (no I or O). A client asking for an existing code joins it, and a client asking for a code that doesn't exist is closed with `sessionEnd` `"roomMissing"`. Clients pass the code with the middleware's `room` option, and learn it from `sessionStart`. Every room starts from its own copy of `game`. For a different config per room, pass a function: `game: (room) => config`.

### Host relay

Party games often run on a projector with phones as controllers. The projector should run the game, so it never waits on the network. With `mode: "relay"` the server keeps no store: a host tab keeps the authoritative one. The server still handles identity, rooms, limits and heartbeat. It forwards each player's accepted events to the host, stamped as usual, and sends the host's messages to the players.

```javascript
createServer({
  mode: "relay",
  hostKey: process.env.HOST_KEY,
  server: httpServer,
  path: "/ws",
  acceptedEvents: ["aim", "fire"],
  rooms: true,
})
```

The projector is a client with `role: "host"` and the key. It connects as soon as the store is made:

```javascript
// on the projector
multiplayer: {
  serverUrl: `wss://${location.host}/ws`,
  role: "host",
  hostKey: new URLSearchParams(location.search).get("key"),
  whitelist: ["aim", "fire", "roundStart"],
}
// on the phones, as usual, with the room the projector shows
multiplayer: { serverUrl: `wss://${location.host}/ws`, room, whitelist: ["aim", "fire"] }
```

- The host sends every event that passes its filters to all the players, including the events it gets from a player, which go to everyone but the sender. To keep a player's event from the others, filter it out on the host (the filter sees `fromServer: true` on events from players). `playerJoin` and `playerLeave` always go through.
- A player gets its identity in `stateInit`, then the state from the host as `stateSync`. The server asks the host for it whenever a player connects, and the host middleware answers by itself.
- When the host goes, players get `hostMissing`, and their events are dropped until it comes back. A new host gets a `playerJoin` for each connected player and sends everyone its state, and players get `hostBack`. A newer host replaces the older one (4003). A wrong key closes the socket (4005, `sessionEnd` `"notHost"`) rather than quietly joining as a player.
- With rooms, only a host opens one: a player asking for no room is closed with 4004. A host asking for a code it had gets it back, even if the room was dropped.
- A host may send messages of up to 1 MiB (whole states) and 20 times the `rate`.
- The engine keeps `hostKey` out of the state, so the snapshots don't carry it. Don't put the key in the page's code: pass it in the projector's URL, or ask for it.

## Options

| Option             | Default                                         |                                                                                                                                                                                                                                                                  |
| ------------------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mode`             | `"server"`                                      | `"relay"` for a host relay                                                                                                                                                                                                                                       |
| `hostKey`          | required in relay mode                          | What the host must send as `key`                                                                                                                                                                                                                                 |
| `game`             | required, except in relay mode                  | Store config, or `(room) => config`                                                                                                                                                                                                                              |
| `server`           | its own                                         | An HTTP server to attach to                                                                                                                                                                                                                                      |
| `path`             | any                                             | Only upgrade requests on this path, such as `"/ws"`                                                                                                                                                                                                              |
| `acceptedEvents`   | all but the reserved                            | Event types clients may send, or `(event) => boolean`. The server's own events (`playerJoin`, `playerLeave`, `stateInit`, `stateSync`, `stateRequest`, `hostMissing`, `hostBack`) and `update`, `create`, `destroy` are never accepted. A host is not held to it |
| `maxPlayers`       | `Infinity`                                      | Per room, reserved slots included. Over it: close code 4001                                                                                                                                                                                                      |
| `maxPayloadBytes`  | `16384`                                         | Bigger messages close the socket (1009)                                                                                                                                                                                                                          |
| `rate`             | `{ perSecond: 30, burst: 60, graceSeconds: 5 }` | Token bucket per socket. Excess messages are dropped, and after `graceSeconds` of steady excess the socket is closed (4008)                                                                                                                                      |
| `reserveSeconds`   | `60`                                            | How long a disconnected player's slot waits                                                                                                                                                                                                                      |
| `heartbeatSeconds` | `25`                                            | Ping interval. A socket that misses a pong is cut                                                                                                                                                                                                                |
| `rooms`            | `false`                                         | `true`, or `{ idleSeconds: 600, codeLength: 4 }`                                                                                                                                                                                                                 |
| `snapshotSeconds`  | `0`                                             | Send everyone the whole state this often, to undo drift. `0` never                                                                                                                                                                                               |
| `fps`              | `60`                                            | Server ticks per second. `0` never ticks. Not in relay mode                                                                                                                                                                                                      |
| `logger`           | `console`                                       | Anything with `info`, `warn`, `error` (pino works)                                                                                                                                                                                                               |

`createServer` returns `{ httpServer, rooms, listen(port), close() }`. `rooms` maps each code to `{ code, store }` (`{ code, hasHost }` in relay mode). Without rooms, the only room is `""`.

Without `acceptedEvents`, clients may send any event except the reserved ones, including `add` and `remove`. That's fine for a prototype among friends, but set the list before anyone else plays.

## How it stays in sync

Each client runs the same handlers on the same events, as in lockstep. When a client connects, it gets the whole state (`stateInit`). After that it gets the events other players send, plus `playerJoin`/`playerLeave`. The client sends every event that passes its filters, including those its handlers notify, and every store runs its handlers on what it receives. So send the cause or its consequences, never both: whitelist `cardPlay`, not the `scoreChange` its handler notifies, or every other store changes the score twice. Anything random or time-based in a handler makes stores drift apart, so use a seeded random generator kept in the state. If drift can't be avoided, turn on `snapshotSeconds`.

## Command line

For a quick try with no server code:

```sh
npx inglorious-server ./src/game.js   # PORT=4000 to change the port
```

The game path is resolved against the folder you run it from. Without one it starts an empty game, which clients fill with their own `add` events (so does `pnpm start` in this package). The CLI accepts every event except the reserved ones.

## Close codes

| Code | Meaning                                           | Client reconnects?                                                  |
| ---- | ------------------------------------------------- | ------------------------------------------------------------------- |
| 4001 | Room full                                         | No (`sessionEnd` `"full"`)                                          |
| 4002 | Replaced by a newer connection of the same player | No (`sessionEnd` `"replaced"`)                                      |
| 4003 | Host replaced by a newer host                     | No (`sessionEnd` `"replaced"`)                                      |
| 4004 | Room doesn't exist                                | No (`sessionEnd` `"roomMissing"`, and the stored room is forgotten) |
| 4005 | Not the host: wrong key, or not in relay mode     | No (`sessionEnd` `"notHost"`)                                       |
| 4008 | Too many messages                                 | Yes, with backoff                                                   |
| 1009 | Message too big                                   | Yes, with backoff                                                   |
