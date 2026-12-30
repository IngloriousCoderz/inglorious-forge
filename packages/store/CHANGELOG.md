# @inglorious/store

## 12.11.2

### Patch Changes

- Fix `store.reset()`, which the Redux DevTools reset calls, losing what entities set up in `create`: `modernControls()`, for one, threw at the next frame. Every entity now gets `destroy`, then the initial ones get `create`

## 12.11.1

### Patch Changes

- Draw the world outside the store. The engine takes `renderers`, functions of the entities and the api that it calls once a frame's events are all handled, so nothing is copied for drawing and every frame shows the state its events left. renderer-2d's `createRenderer` hands the engine a renderer instead of a system, and `renderingSystem` is now `worldRenderer`.

## 12.11.0

### Minor Changes

- Multiplayer middleware: `role: "host"` with a `hostKey`, for `@inglorious/server` 21.2's relay mode. The host's store is the authority: it connects as soon as the store is made, dispatches the players' events with `fromServer`, sends every event passing its filters to the players (those from a player to all but the sender; `playerJoin`/`playerLeave` always), and answers the server's requests for the state. Its `sessionStart` payload is `{ room }`. `sessionEnd` has a new reason, `"notHost"` (wrong key), and `"replaced"` also covers a host replaced by a newer one. A `stateInit` without a payload (from a relay) no longer clears the state.

## 12.10.0

### Minor Changes

- Multiplayer middleware, for `@inglorious/server` 21.1: keeps the player's token in `sessionStorage` (`storage` option, `null` for none) and sends it back to reconnect as the same player; dispatches `sessionStart` `{ playerId, room }` and `sessionEnd` `{ reason }` locally; stamps its own events with `playerId` as the server does (`stampSender` in `client/sender.js`); `room` option; reconnects with exponential backoff and full jitter (`reconnectionDelay` is now the first ceiling, `maxReconnectionDelay` 30 s), no longer reconnecting twice after an error; stops reconnecting when the server says the room is full or missing or the player opened elsewhere; applies `stateSync`; defaults to `wss:` on an `https:` page.
- An entity without a `type` no longer crashes the store when it is created.

## 12.9.6

### Patch Changes

- In `devMode`, the structural-sharing strategy no longer throws "Cannot freeze array buffer views with elements" when an entity holds a typed array: the state is frozen by the store, which leaves typed arrays writable, rather than by Mutative.
- Updated dependencies
  - @inglorious/utils@5.7.0

## 12.9.5

### Patch Changes

- In `devMode`, freezing the state no longer throws on an entity holding a typed array (such as a `Float32Array` field of a simulation): typed arrays cannot be frozen, so they are left writable.
- Updated dependencies
  - @inglorious/utils@5.5.0

## 12.9.4

### Patch Changes

- `AsyncCall` defaults its parameter to `unknown` instead of `{}`, and the dispatch from `createRTKCompatDispatch` types the thunks it ignores as functions instead of `Function`.
- Updated dependencies
  - @inglorious/utils@5.4.4

## 12.9.3

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/utils@5.4.3

## 12.9.2

### Patch Changes

- Type `createDevtools`'s options and the `connect`, `disconnect` and `send` it returns, the `api` of OpenUI's `render` and of `withRealtime`'s `create`, and the router's unused `init` and `popstate` payloads as `void`. An untyped store's `types` take behavior functions, through the new `AnyBehavior`. `withDebounce`, `withThrottle`, `withErrorBoundary` and `withLiveReload` keep the types of what they wrap; the error boundary's `error` is `unknown`
- Updated dependencies
  - @inglorious/utils@5.4.2

## 12.9.1

### Patch Changes

- Storage defaults to the browser's `localStorage` only (`window.localStorage`), never Node's: during an SSX build or a server render, `withStorage`, the i18n locale, `createNativeStorage`'s browser fallback and the `readJSON`/`writeJSON` helpers keep nothing instead of sharing Node's process-wide store between requests, and Node 26 no longer warns that `--localstorage-file` was not provided.
- Updated dependencies
  - @inglorious/utils@5.4.1

## 12.9.0

### Minor Changes

- In `devMode`, `copy-on-dispatch` freezes the entities each update copied, so a write after an `await`, or to an entity read through the api, throws a clear error instead of changing the state without an event. Production pays nothing.

## 12.8.0

### Minor Changes

- In `devMode`, a handler that writes to an entity it was not given, such as one read with `api.getEntity()`, throws an error that names it and says to notify that entity instead; the initial state is frozen too. `compute` and `createSelector` are exported from `@inglorious/store`, as its types declared. A handler that throws rolls back its whole update and no longer leaves the store unable to process events. Apps made with `create-app` turn `devMode` on in development.

### Patch Changes

- An `async` handler that touches its entity after an `await` now fails with an error that names the handler and says what to do, with the browser's revoked-proxy error as its `cause`. `fsm` returns its handlers' results, so this works under state machines too.

## 12.7.0

### Minor Changes

- Each event is now its own transaction: the handlers of one event read, through `api.getEntity()` and `api.getEntities()`, the state as the previous event left it, and the next event in the queue reads what they changed. Guards no longer need their own copy of the session. The store warns about an entity whose type looks misspelled and about a targeted event that nothing answers, takes a `devMode` option in place of reading `game.devMode`, and queues an event notified by a subscriber until the subscribers have run.

### Patch Changes

- `optimistic` now throws when given a behavior with no `*Run` handler or with several, instead of crashing on the first case and silently picking the first handler on the second.

## 12.6.2

### Patch Changes

- A `withStorage` restore from a storage answering with promises brings the stored fields back as they were, rather than only the ones no handler had changed while waiting.

## 12.6.1

### Patch Changes

- Several `withStorage` on one type each restore their own fields from a storage answering with promises: an outer one no longer swallows the restore of an inner one.

## 12.6.0

### Minor Changes

- `withStorage` takes a storage whose `getItem` answers with a promise, such as Capacitor Preferences: the entity starts with its defaults, and `storageRestore` brings back the fields no handler changed meanwhile. A type's own `storageRestore` hears what came back.

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.4.0

## 12.5.0

### Minor Changes

- Add `withStorage(fields, { key, storage })` in `@inglorious/store/storage`: an entity's fields come back from storage when it is created and are written back when a handler changes them, so the entity stays the one source of truth and storage is a byproduct.

## 12.4.0

### Minor Changes

- Add `handleRequest` to `@inglorious/store/async`, the helper to prefer for async work the entity shows: it keeps `status` (`"loading"`, then `"success"` or `"error"`) and `error` (through `toError`), and drops the answer of a call that a newer one replaced. It takes `handleAsync`'s `scope` too. `handleAsync` stays as the lower level.

## 12.3.0

### Minor Changes

- - Typed events: `Api`, `Store` and `createStore` take the app's events as a third type argument, read from the types' own declarations with `EventsOf<CounterType | LabelType>`. `notify` then checks the event's name, after any target (`` `#${entity.id}:add` ``), and its payload. The store's own events are always allowed, and a typed api is still an `Api`. Without the argument nothing changes.
  - `defineType<Entity, AppApi>()({ ... })` checks a behavior member by member, so a template's sub-renderers can take props: `render(props, api)` takes the entity as its props, a sub-renderer `renderX(props, ownProps, api)` keeps the types it declares, and every other member is a handler, whose entity and api are inferred.
  - `@inglorious/web` re-exports the store's `Api` interface instead of aliasing it, so an app can tell its api the events of types whose handlers take that same api, and `mount` gives a typed store's events to the root render.

## 12.2.0

### Minor Changes

- Every event of an async call carries its `callId`: `Start` and `Run` get `{ payload, callId }`, `Success` gets `{ result, callId }`, `Error` gets `{ error, callId }` and `Finally` gets `{ callId }`. The handlers given to `handleAsync` still receive the bare payload, result or error. A handler that answers these events directly, such as a state's `loadSuccess(entity, { result })`, now unwraps them. `optimistic` keeps one snapshot per call, so overlapping calls on the same entity no longer overwrite or delete each other's, and takes a `rollback(entity, payload, api)` option that undoes a failed call's own change in place of restoring the snapshot.

### Patch Changes

- `setType` sends `create` to the entities already of a type it registers for the first time. Entities declared before their type was loaded, such as a lazy page's, used to miss it.

## 12.1.1

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs

## 12.1.0

### Minor Changes

- Middlewares now take the store and return it, changed or wrapped, so they can wrap any part of it, not only `dispatch`. One that only cares about events replaces `store.dispatch` with a function that calls the previous one. The first middleware wraps all the others, so events pass through them in the order listed. The devtools and multiplayer middlewares work the new way, and the `Middleware` type matches.

## 12.0.0

### Major Changes

- The `"full-clone"` update strategy is now `"copy-on-dispatch"`, and it no longer copies the whole state on every update: it copies each entity the first time an event is dispatched to it. A game that changes thousands of entities per turn pays only for the ones it touches, and a frame on which only the pointer moves copies only the pointer.

  - Rename `updateStrategy: "full-clone"` to `updateStrategy: "copy-on-dispatch"`. `"full-clone"` throws a `TypeError`, like any other unsupported strategy.
  - Entities that no handler is given and no system reads keep their previous reference, as they do under structural sharing.
  - Handlers still receive a plain object without a proxy, so writing to it costs nothing however often it happens. This is what makes the strategy faster than structural sharing when most entities change at once.
  - A system receives every entity, so each entity it reads through its first argument is copied in case it is written to. A system that only needs to look, such as a readout counting entities, should read from `api.getEntities()` and write through its first argument only what it changes.
  - A `patch` takes a copy of the entity before merging, so nothing it keeps is shared with the previous state.
  - Entities are copied with `clone` from `@inglorious/utils`, so vectors stay vectors. `structuredClone`, which the strategy used before, dropped the tag that marks an array as a vector.
  - Writing to an entity fetched with `api.getEntity()` during an update still mutates the previous state. Whether the write also survives depends on whether that entity has been copied yet, so mutate the entity passed to the handler instead.

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.1.0

## 11.3.0

### Minor Changes

- `fsm` and `scenes` move here from `@inglorious/engine`, since neither is game-specific: import them from `@inglorious/store/fsm` and `@inglorious/store/scenes`. Store subpaths without an extension, such as `@inglorious/store/async`, now resolve outside a bundler too.

  - `fsm(states)` turns a type into a finite state machine in the manner of the OOP State pattern. A state's handler replaces the type's handler for the same event, a handler moves the entity by assigning `entity.state` (`"default"` when it has none), and a move broadcasts `stateChange` with `{ entityId, from, to }`.
  - `scenes(scenesByState)` puts each state's entities up and takes the previous state's down, patching those both states share. In a web app it gives entities a lifetime tied to a state: page-scoped entities, wizard steps, auth and edit modes.
  - TypeScript: both infer the entity and the api inside a typed store's `types`. Declaring `state: "closed" | "open"` on the entity checks state names, in the states object and in assignments. `StateChangePayload` types a listener's payload.
  - `@inglorious/store/async`, `/optimistic`, `/select`, `/test` and `/api` failed to resolve in Node, because the `./*` export pointed to files without `.js`; they resolve now. Paths with `.js`, such as `@inglorious/store/store.js`, still resolve, for import maps.
  - `async.js` and `optimistic.js` move to `src/behaviors/`, and `fsm.js` and `scenes.js` to `src/behaviors/state-machine/`, with their type declarations mirrored under `types/`. Import them by their short paths; `@inglorious/store/async.js` and `@inglorious/store/optimistic.js` no longer exist.

## 11.2.0

### Minor Changes

- `handleAsync` names and types the events it generates, so TypeScript checks them. At runtime, a `finally` handler wrapped in `optimistic` receives the api, which it got as `undefined` before.

  - `handleAsync("load", ...)` returns `load`, `loadRun`, `loadSuccess`, `loadError`, `loadFinally` and an optional `loadStart`, each with its payload, rather than handlers by any name. A misspelled event, such as `loadSucess`, is an error.
  - The handlers receive the app's api: with `satisfies EntityType<ModelEntity, AppApi>`, or with `api: AppApi` annotated, which was an error before.
  - `AsyncEvents<"load", ModelEntity, void, Manifest, AppApi>` lists the generated events in a type alias in one go.
  - `optimistic` keeps the events' names and types, and types its factory's payload and api.
  - The api type that `EntityType`, `EventHandler`, `Renderer`, `Behavior`, `TypeDefinition`, `handleAsync` and `optimistic` take must be an `Api`, such as the app's `Api<AppEntity, AppState>`, rather than any `Api<any, any>`.
  - Explicit type arguments, `handleAsync<TodoListEntity, void, Todo[]>(...)`, still work, but the event names are then plain strings.

## 11.1.0

### Minor Changes

- TypeScript checks a whole app with no casts. This changes types that TypeScript apps use; nothing changes at runtime.

  - `createStore<AppEntity, AppState>({ types: { Counter } })` checks each type against the entities of its name. Drop `types as unknown as TypesConfig<AppEntity>`: the cast no longer fits.
  - Declare a type's events and payloads with a `type` alias and write the type against it, `const Counter: CounterType = { ... }`: its parameters are inferred, and misspelled handlers and wrong payloads are errors. Turn existing `interface CounterType` declarations into `type CounterType =`: an interface does not fit `types`. As a less rigorous shorthand, `{ ... } satisfies EntityType<CounterEntity, AppApi>` infers the entity and the api without a declaration. `render` gets the api second, and behavior arrays, such as `[Chart, withRealtime]`, type too.
  - `BaseEntity` no longer accepts any field: declare each one on the entity, so a misspelled field is an error. It declares `id?: string` and `updatesWhilePaused?: boolean`. Handlers receive the entity with `id: string` (`Stored<TEntity>`), and so do `api.getEntity` and `api.getEntities`.
  - An app's `Api<AppEntity, AppState>` is accepted wherever the plain `Api` is, without the method bivariance the previous version relied on.
  - `compute` and `createSelector` infer the result function's arguments and the state; explicit type arguments still work.
  - `trigger` and `createMockApi` are typed as they work: `trigger(entity, Counter.add, 2)` returns `{ entity, events }`. `trigger`'s default mock api now holds the entity, so a handler can read it with `api.getEntity`.

## 11.0.5

### Patch Changes

- - An app's own `Api<AppEntity, AppState>` is accepted wherever the plain `Api` is, so passing it to `Chart.render`, `DataGrid.render` and the like no longer needs a cast. Event handlers in `EntityType` are checked as methods are, and `createStore` no longer infers the entity type from `types`.
  - UI component types (`ButtonType`, `DataGridType`, …) are type aliases rather than interfaces, so they fit a store's `types` as `ChartType` does.
  - `@inglorious/ui` declares its components for TypeScript at the root too: `import { Button } from "@inglorious/ui"` typechecks.
- @inglorious/utils@5.0.0

## 11.0.4

### Patch Changes

- TypeScript improvements:

  - `entities` can leave out the entities `autoCreateEntities` creates, instead of having to list every one in the state type.
  - `api.getEntity("i18n")` is typed as the state's `i18n` entity rather than the union of all entities, so its fields have their own types instead of `any`. Ids the state type does not name still give the union.

- `setType` notifies subscribers when it replaces a type, so a hot-reloaded type re-renders right away instead of at the next event. Adding a type, as a lazy `api.render` does, still notifies no one.

## 11.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0

## 11.0.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0

## 11.0.1

### Patch Changes

- Add HMR Vite plugin

## 11.0.0

### Major Changes

- Separate exports

## 10.0.0

### Major Changes

- Use PascalCase for type names

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.8.0

## 9.6.0

### Minor Changes

- Allow getting all entities by type

## 9.5.3

### Patch Changes

- Fix state init in RTK migration

## 9.5.2

### Patch Changes

- Auto-update once after store initialization

## 9.5.1

### Patch Changes

- Initialize state directly instead of notifying events

## 9.5.0

### Minor Changes

- Remove allowTypes flag in favor of entity auto-creation

## 9.4.0

### Minor Changes

- Add api.select()

## 9.3.1

### Patch Changes

- Decrease bundles size
- Updated dependencies
  - @inglorious/utils@3.7.3

## 9.3.0

### Minor Changes

- Add functions for migration from RTK

## 9.2.0

### Minor Changes

- Add `autoCreateEntities` config option to store

## 9.1.0

### Minor Changes

- Add and document the compute() function for derived state

## 9.0.1

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/utils@3.7.2

## 9.0.0

### Major Changes

- Consolidate route config and type changing

## 8.0.1

### Patch Changes

- Exclude tests from NPM package
- Updated dependencies
  - @inglorious/utils@3.7.1

## 8.0.0

### Major Changes

- Notify lifecycle events as targeted

## 7.1.4

### Patch Changes

- Add lazy loaded routes feature

## 7.1.3

### Patch Changes

- Add a client-server Inglorious Web demo

## 7.1.2

### Patch Changes

- Improve web framework docs

## 7.1.1

### Patch Changes

- Fix events broadcasting instead of triggering single entities
- Add TS lint rules
  - @inglorious/utils@3.7.0

## 7.1.0

### Minor Changes

- Add type retrieval function in store

## 7.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.7.0

## 6.2.1

### Patch Changes

- Add directory info in every package.json
- Updated dependencies
  - @inglorious/utils@3.6.3

## 6.2.0

### Minor Changes

- Provide convenience functions for event handler testing

## 6.1.3

### Patch Changes

- Add tests and provide different file structure on RT example

## 6.1.2

### Patch Changes

- Simplify type definitions in example TS app

## 6.1.1

### Patch Changes

- Add type safety

## 6.1.0

### Minor Changes

- Turn devtools enhancer into a middleware

### Patch Changes

- Add real-time app example

## 6.0.1

### Patch Changes

- Improve store's README docs

## 6.0.0

### Major Changes

- Move all eager logic to store and devtools

## 5.5.0

### Minor Changes

- Simplify behavior definition

## 5.4.1

### Patch Changes

- Cleanup API augmentation with middlewares

## 5.4.0

### Minor Changes

- Add eager mode by default on store

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.6.2

## 5.3.0

### Minor Changes

- Enable eager mode by default on store

## 5.2.0

### Minor Changes

- Create react-store package

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.6.1

## 5.1.0

### Minor Changes

- Move multiplayer middleware and devtools to store

## 5.0.1

### Patch Changes

- Document store as a standalone state manager

## 5.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.6.0

## 4.0.5

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.5.3

## 4.0.4

### Patch Changes

- Updated dependencies [84025bf]
  - @inglorious/utils@3.5.2

## 4.0.3

### Patch Changes

- Updated dependencies [9d76980]
  - @inglorious/utils@3.5.1
