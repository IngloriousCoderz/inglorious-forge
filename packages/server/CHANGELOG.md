# @inglorious/server

## 21.2.1

### Patch Changes

- README and skill corrected: the client middleware does send events its handlers notify (they go through `store.dispatch`); whitelist the causes, not their consequences.

## 21.2.0

### Minor Changes

- Host relay mode, from what Cyber Vikings and Echo Chamber built for a projector with phones: `createServer({ mode: "relay", hostKey })` keeps no store and needs no `game`. A host (a client connecting with `role=host` and the key; the store middleware's `role: "host"`) keeps the authoritative store. The server still handles identity, rooms, limits and heartbeat, forwards each player's accepted events to the host, stamped and with `from`, and sends the host's messages to every player, to all but `except`, or to `to`. Players get their identity in `stateInit` and the state from the host: the server asks with `stateRequest` when a player connects, when a host arrives, and every `snapshotSeconds`. Players get `hostMissing`/`hostBack`; a new host gets a `playerJoin` for each connected player; a newer host replaces the older (4003); a wrong key, or a host on a server that keeps the store, is closed with 4005 rather than joining as a player. The key is compared in constant time. With rooms, only a host opens one, and it can reopen its code. A host may send up to 1 MiB per message and 20 times the `rate`.
- `stateRequest`, `hostMissing` and `hostBack` are reserved: clients can't send them.
- `inglorious-server` with no game starts an empty one again, and the package's `start` script is back: 21.1 made both fail, which took down the hosted server of the engine docs' multiplayer demo.

## 21.1.0

### Minor Changes

- Rewritten as a library, from what three hackathon teams had to build for themselves (Cyber Vikings, edge_case, Echo Chamber). `createServer({ game, server, path, ... })` starts nothing on import, attaches to an HTTP server of your own (to serve your build from the same port) or makes one, and returns `{ httpServer, rooms, listen, close }`. The `inglorious-server` command is now a thin wrapper that resolves the game against the working directory (it used to look in the package's own folder, so it never found a project's game).
- Every event a client sends is stamped with the sender's `playerId` in its payload (plain-object or missing payloads), overwriting what the client put there. Players get `playerJoin`/`playerLeave` events. Clients get a secret token with `stateInit` and reconnect with it to the same player within `reserveSeconds`; a newer socket replaces an older one.
- Safe defaults: `acceptedEvents` (list or predicate). The server's own events and `update`/`create`/`destroy` are never accepted from clients. `maxPlayers`, `maxPayloadBytes`, a token-bucket `rate` limit, a heartbeat that cuts dead sockets, and cutting clients that stop reading.
- Optional `rooms`: a store per room code, each from its own copy of `game` (or `game(room)`), dropped when empty for `idleSeconds`.
- The server now really runs the game: each tick notifies `update` with the seconds passed (capped at 0.25 s), as the engine does. It used to call `store.update()` with no event, so `update` handlers never ran. `fps` sets the rate, and `snapshotSeconds` resends the whole state as `stateSync`.
- `pino` dropped: `logger` option, `console` by default.
- README rewritten for installing it as a dependency, with the store and engine versions it pairs with.

## 21.0.12

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/store@12.9.3
  - @inglorious/utils@5.4.3

## 21.0.11

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/store@12.1.1

## 21.0.10

### Patch Changes

- Updated dependencies
  - @inglorious/store@12.1.0

## 21.0.9

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0

## 21.0.8

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.3.0

## 21.0.7

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.2.0

## 21.0.6

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.1.0

## 21.0.5

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.5
  - @inglorious/utils@5.0.0

## 21.0.4

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@11.0.4

## 21.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/store@11.0.3

## 21.0.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/store@11.0.2

## 21.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.1

## 21.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.0

## 20.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@10.0.0
  - @inglorious/utils@3.8.0

## 19.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.6.0

## 18.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.3

## 18.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.2

## 18.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.1

## 18.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.0

## 17.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.4.0

## 16.0.1

### Patch Changes

- Decrease bundles size
- Updated dependencies
  - @inglorious/store@9.3.1
  - @inglorious/utils@3.7.3

## 16.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.3.0

## 15.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.2.0

## 14.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.1.0

## 13.0.1

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/store@9.0.1
  - @inglorious/utils@3.7.2

## 13.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.0.0

## 12.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@8.0.1
  - @inglorious/utils@3.7.1

## 12.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@8.0.0

## 11.0.4

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.4

## 11.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.3

## 11.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.2

## 11.0.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@7.1.1
  - @inglorious/utils@3.7.0

## 11.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.0

## 10.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.7.0
  - @inglorious/store@7.0.0

## 9.0.1

### Patch Changes

- Add directory info in every package.json
- Updated dependencies
  - @inglorious/store@6.2.1
  - @inglorious/utils@3.6.3

## 9.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.2.0

## 8.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.3

## 8.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.2

## 8.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.1

## 8.0.0

### Minor Changes

- Turn devtools enhancer into a middleware

### Patch Changes

- Add real-time app example
- Updated dependencies
- Updated dependencies
  - @inglorious/store@6.1.0

## 7.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.1

## 7.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.0

## 6.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.5.0

## 5.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.4.1

## 5.0.0

### Patch Changes

- Add eager mode by default on store
- Updated dependencies
  - @inglorious/store@5.4.0
  - @inglorious/utils@3.6.2

## 4.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.3.0

## 3.0.0

### Patch Changes

- Create react-store package
- Updated dependencies
  - @inglorious/store@5.2.0
  - @inglorious/utils@3.6.1

## 2.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.1.0

## 1.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.0.1

## 1.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.6.0
  - @inglorious/store@5.0.0

## 0.3.3

### Patch Changes

- Add an example of IngloriousScript with TypeScript
- Updated dependencies
  - @inglorious/utils@3.5.3
  - @inglorious/store@4.0.5

## 0.3.2

### Patch Changes

- Updated dependencies [84025bf]
  - @inglorious/utils@3.5.2
  - @inglorious/store@4.0.4

## 0.3.1

### Patch Changes

- Updated dependencies [9d76980]
  - @inglorious/utils@3.5.1
  - @inglorious/store@4.0.3
