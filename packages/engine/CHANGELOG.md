# @inglorious/engine

## 24.21.0

### Minor Changes

- 8bdd49a: Add `secondaryMotion()` to let a sprite part lag behind horizontal acceleration. Its damped spring keeps the tilt in radians on `entity.secondary.angle`.

### Patch Changes

- 2bebfef: Dynamic `tankControls()` and `shooterControls()` now set `entity.acceleration` in world space so sprite parts lag behind movement in the correct direction.
- Updated dependencies [2bebfef]
  - @inglorious/utils@5.16.0
  - @inglorious/store@12.11.2

## 24.20.0

### Minor Changes

- Improve the `Audio` type: `stream: true` plays a sound (music) from an `<audio>` element as it downloads instead of decoding it whole before the game starts; the entity's `volume` and `muted` set how loud every sound is, changed with `audioVolumeChange` and `audioMutedChange`; a one-shot played again no longer cuts the copy still playing, and `stopSound` stops every copy; one-shots asked for before the first gesture are dropped instead of all sounding at once when it comes; each Audio entity has its own sounds and levels, and one added while the game runs loads its sounds on `create`

## 24.19.0

### Minor Changes

- Draw the world outside the store. The engine takes `renderers`, functions of the entities and the api that it calls once a frame's events are all handled, so nothing is copied for drawing and every frame shows the state its events left. renderer-2d's `createRenderer` hands the engine a renderer instead of a system, and `renderingSystem` is now `worldRenderer`.

### Patch Changes

- Updated dependencies
  - @inglorious/store@12.11.1

## 24.18.0

### Minor Changes

- Multiplayer input belongs to its player: an entity with a `playerId` answers only the movement events (`createMovementEventHandlers`, so modern, tank and shooter controls) and `jump` that player sent. `@inglorious/server` stamps every event with its sender's `playerId`, and the client stamps its own, so another player's `moveLeft` no longer moves your character. Entities without a `playerId`, and events without a sender, behave as before. `isOwnInput(entity, payload)` is exported from `behaviors/controls/event-handlers.js` for a game's own input handlers. The docs' multiplayer demo uses it: each game adds its character with its `playerId` when the session starts.

## 24.17.2

### Patch Changes

- A `multiplayer` option with a `hostKey` (a host on an `@inglorious/server` relay) keeps the key out of the `game` entity, so the state the host sends the players doesn't carry it.

## 24.17.1

### Patch Changes

- The `multiplayer` option keeps the game's own `blacklist`: the engine used to replace it with its core events.

## 24.17.0

### Minor Changes

- Steering behaviors can be combined, completing the port of Ian Millington's _AI for Games_ (3rd ed., chapter 3, "Movement"). Every dynamic behavior in `ai/movement/dynamic/` now also has a `…Steering` function (`seekSteering`, `arriveSteering`, `alignSteering`, `wanderSteering`…) returning the acceleration it asks for, `{ linear, angular }`, or `null` when it asks nothing; the existing functions keep their signature and are that steering applied with `integrate(entity, steering, dt)` (they now also return `acceleration`). New in `dynamic/steering.js`: `integrate`, `blend(entity, [[steering, weight], ...])` (weighted blending, capped at `maxAcceleration`/`maxAngularAcceleration`) and `prioritize(steerings, { epsilon })` (the first steering asking for something). New behaviors, from the SWARM hackathon game: `separationSteering`, `cohesionSteering` and `alignmentSteering` (Reynolds' boids, over neighbors the game picks) and `avoidWallsSteering(entity, size, { lookahead, avoidDistance })`, which looks ahead along the velocity and steers away from the arena's walls. `wanderSteering`/`wander` take a seeded `rng` to stay deterministic; `pursue`/`evade` accept a target without `velocity`.

## 24.16.0

### Minor Changes

- A film grammar for story-driven games, from the AGAIN hackathon game, in `behaviors/film.js`. `createFilm({ size, focus, cutSeconds, pushIn, pushSeconds })` and `film()` show one still picture per shot (an image id, `null` for black) that slowly pushes in (6% over 12 s by default); the film type's own handlers call `cut(entity, shot)` to change shot through black (0.6 s). `filmBlack(entity)` says how black the frame is, so what stands in front of the shot can fade with it; `shownShot` and `pushZoom` are what a renderer reads. `createTitleCard({ cardSeconds })`, `titleCard()` and `showTitleCard(entity, title, subtitle)` show a card for a moment, with `titleCardOpacity` fading it in and out. Drawn by `@inglorious/renderer-2d/film.js`.

## 24.15.0

### Minor Changes

- `Images` can keep an image the game made rather than loaded: `api.getType("Images").set(id, canvas)` stores a canvas (or an `ImageBitmap`) under an id, and entities name it as they name a loaded image. Pixel art baked by `@inglorious/renderer-2d/image/pixels.js` is drawn by `renderSprite` this way. The image itself stays out of entities, which the store copies and cannot copy a canvas.

## 24.14.0

### Minor Changes

- Events say what happened, never what to do about it, so the two effect commands are gone. **Breaking**, released as a minor on purpose (the engine has a single user):
  - `soundPlay` and `soundStop` are no longer events. The Audio type plays its sounds in its own handlers, answering the game's events, with `playSound(entity, name)` and `stopSound(entity, name)` from `behaviors/audio.js`: `Audio: { ballPaddleHit(entity) { playSound(entity, "paddleHit") } }`. `createGame`'s `playedSounds` still lists every sound played.
  - `emitBurst` and the `particlesBurst` event are gone. A particles entity has its own type, which answers the game's events with `burst(entity, params)` on its own pool: `Debris: [particles(), { brickHit(entity, ...) { burst(entity, {...}) } }]`.
  - The Breakout, Pong and Flapper examples and the docs show the new way.

## 24.13.0

### Minor Changes

- Run the store with `updateStrategy: "copy-on-dispatch"` by default, as the docs already said: a big plain world in one entity no longer pays for a draft proxy on every object (300 organisms: 14 ms a frame down to 0.6 ms), and past states keep their typed arrays as they were. `updateStrategy` is now declared in `GameConfig`; `"structural-sharing"` brings the proxy back. A game that keeps DOM nodes or non-cloneable class instances in its entities gets a `DataCloneError`: keep them in module scope or a behaviour's closure, or choose structural sharing.

## 24.12.1

### Patch Changes

- A tab back from the background no longer jumps the game ahead: a frame's `deltaTime` is capped at a quarter of a second (or one interval of a slower `fixed` loop), the time a page spends hidden is not played at all, and the animation frame loop measures its first frame from when it starts. Games hear `visibilityChange` (`"hidden"` or `"visible"`) to pause or open a menu if they want, and `Audio` goes quiet while the page is hidden

## 24.12.0

### Minor Changes

- A pressable button names what it notifies `event` in place of `action`, since it is an event like any other, and carries its `payload` if it has one, so buttons that differ by one value share an event: `{ type: "Button", event: "levelPlay", payload: 3 }`.
- The `game` entity handles `pauseToggle`: it notifies `pause` or `resume`, whichever is due, so one key or button can do both (`Space: "pauseToggle"`) without each game writing its own toggle. A state that does more on it, such as playing a sound, still answers it itself.
- `recorded()` handles `recordingSave` in place of `saveRecording`, so its events are all named as things that happen, subject first (`replayLoad`, `replayStop`): notify `recordingSave` to download the session.

## 24.11.0

### Minor Changes

- Add `phaseAt` and `durationOf` (`animation/timeline.js`), to script a cutscene as named phases in order, and `math/easing.js`: the easing curves of easings.net (`easeIn`, `easeOut` and `easeInOut` for Sine, Quad, Cubic, Quart, Quint, Expo, Circ, Back, Elastic and Bounce), `linear`, `smoothstep`, `smootherstep`, and `flip` and `inOut` to make the other halves of a curve of one's own, to feed to `lerp`

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.10.0
  - @inglorious/store@12.9.6

## 24.10.0

### Minor Changes

- The `recorded()` behavior takes a `storageKey`: the session is kept in local storage every few seconds while playing and whenever a run starts, and carried on when the page opens again, so a tab closed by mistake loses little and a saved file holds both visits; past a million characters the stored copy leaves out the oldest runs. A recorder's `resume(session)` puts a session saved earlier before the runs recorded from now on

## 24.9.0

### Minor Changes

- `core/address.js` keeps what a game is playing in the page's address: `pageInAddress`, `choiceInAddress` and `countInAddress` read the path's last segment and the query, `noteInAddress` and `notePageInAddress` note them with `replaceState`, leaving a path served from a file (as on itch.io) alone
- `createRecorder` and `isSession` move from `@inglorious/utils/data-structures/recorder.js` to `@inglorious/engine/core/recorder.js`, next to the `recorded()` behavior that uses them: recording a deterministic simulation turn by turn is a game's concern, and utils keeps to helpers any app could use
- The `sceneDrag()` behavior drags across the scene the same with a mouse and with the first finger: it keeps `pointer` and `dragging` on the entity and calls the type's `sceneDrag(entity, { from, to }, api)` on each move while dragging

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.9.0
  - @inglorious/store@12.9.6

## 24.8.0

### Minor Changes

- The `recorded()` behavior records an entity holding a deterministic simulation turned on `tick`, run by run with the player's inputs by turn, saves the session as a JSON file and plays one back, telling runs that end differently from the recording

## 24.7.0

### Minor Changes

- `engine.notify(type, payload)` tells the game something from outside it, such as a file dropped on the page, without reaching into the store

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.8.0
  - @inglorious/store@12.9.6

## 24.6.0

### Minor Changes

- Particles are a crowd in one entity instead of one pooled entity each, and the entity pool middleware is gone. `createParticles({ id, capacity, image, size, layer })` makes a `Particles` entity holding a typed-array pool (`entity.particles`, from `@inglorious/utils/data-structures/pool.js`); `particles()` moves and fades its particles and takes bursts; `emitBurst(api, { into, ... })` sends a burst to the entity with that id, and `burst(entity, params)` adds one directly. A burst no longer carries `size`, `layer`, `image` or `type`: they belong to the entity. `renderParticles` in `@inglorious/renderer-2d/particles.js` draws them, tinting the image or filling squares. Removed: the `spawn` and `despawn` events, `api.getAllActivePoolEntities`, `api.findCollision` (import `findCollision` from `@inglorious/engine/collision/detection.js`), `getEntityPoolsStats`, `game.pooled` in `@inglorious/engine/test`, and the `particle()` behaviour. Short-lived entities are `add`ed and `remove`d; crowds handled as a whole go in a pool.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.9.6
  - @inglorious/utils@5.7.0

## 24.5.0

### Minor Changes

- Buttons light up and work with a finger: `hover()` announces `entityHoverStart` and `entityHoverEnd`, `button()` keeps `hovered` from them and is pressed by `entityTouchStart`/`entityTouchEnd` as well as the mouse, and the new `pressable()` notifies a button's `action` when it is pressed
- `hover()` shows the hand only over entities that answer `entityPress`: a hitbox that only blocks the pointer, such as a veil behind a dialog, keeps the arrow
- What the pointer lands on is what is drawn on top: `findCollision` now looks in the reverse of the drawing order, by `layer` first, instead of by position alone, so a button over a full-screen veil is found before the veil. The order is shared as `drawOrder` in `@inglorious/engine/core/draw-order.js`, which `renderer-2d` draws by

## 24.4.0

### Minor Changes

- The `ticks` system keeps its rate whatever the frame rate. Each turn covers exactly `1 / fps` seconds and leftover time carries on to the next frame, where it used to be thrown away (at 30 turns a second on frames of 0.016 s, a world turned about 21 times a second). A frame that covers several intervals notifies several turns, up to `maxPerFrame` (64 by default); time beyond that is dropped. `game.timeScale` runs the clock faster or slower: 4 is four times as fast, 0 holds it.

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.6.0
  - @inglorious/store@12.9.5

## 24.3.0

### Minor Changes

- `@inglorious/store` is now a peer dependency, as it already is for web, react-store, server and ui. List it in your own `package.json` (`pnpm add @inglorious/store`): the game or site and the framework then share one copy of the store, and importing `fsm`, `scenes` or `patch` from `@inglorious/store` works under pnpm's strict `node_modules`. npm and pnpm install missing peers on their own, so existing projects keep working.

## 24.2.2

### Patch Changes

- `createGame` from the test helpers defaults its extra moves to `Record<never, never>` instead of `{}`.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.9.4
  - @inglorious/utils@5.4.4

## 24.2.1

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/store@12.9.3
  - @inglorious/utils@5.4.3

## 24.2.0

### Minor Changes

- Ship TypeScript types for every module of the engine and the 2D renderer, with the shared ones (`GameConfig`, `GameEntity`, `Entity`, `GameApi`, `GameType`, `Handler`, `Render`) in `@inglorious/engine`. The `ts` and `its` game templates use them in place of declaring the packages as untyped

### Patch Changes

- Fix a stick's axis moving at full speed one way whichever way it was pushed, `bouncy` never bouncing on `land`, `flip` never turning at the bounds, and `renderTilemap` drawing every tile from the top-left of the sheet. `rotate` by no angle, and so `fromAngle(0)`, returns a new vector rather than `UNIT_VECTOR` itself, and `applyGravity` returns its position as a vector
- Updated dependencies
- Updated dependencies
  - @inglorious/utils@5.4.2
  - @inglorious/store@12.9.2

## 24.1.5

### Patch Changes

- Removes the busy-wait `elapsed`, `lag` and `flash` loops and passes the game's `devMode` to the store.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.7.0

## 24.1.4

### Patch Changes

- - `readJSON` and `writeJSON` move from `@inglorious/engine/storage.js` to `@inglorious/utils/storage.js`, so apps that are not games can save and load JSON from `localStorage` too. `@inglorious/engine/storage.js` is gone: import them from utils.
  - `writeJSON` answers `false` where there is no storage at all, rather than claiming a write that never happened, and `readJSON` answers the fallback where reading throws, such as storage blocked by the browser.
- Updated dependencies
  - @inglorious/utils@5.2.0

## 24.1.3

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/store@12.1.1

## 24.1.2

### Patch Changes

- Write the entity pool middleware the new way, wrapping the store's `dispatch`.
- Updated dependencies
  - @inglorious/store@12.1.0

## 24.1.1

### Patch Changes

- Relative imports name the file they import, so the entity pool middleware and the 2D renderer load in Node without a bundler.
- @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0

## 24.1.0

### Minor Changes

- `ticks({ fps, event })` in `@inglorious/engine/systems/ticks.js` gives a whole world one clock, for games where everything turns in step: a generation of Life, a day of a simulation, a turn of a board game.

  - It notifies `tick` whenever a turn is due, carrying the time the turn covers, and whatever turns with the world handles `tick` instead of `update`. The loop keeps running as fast as the screen takes it, so the pointer and the controls never wait on the world.
  - It is much cheaper than `atFps` on every entity for a large world. An entity with `atFps` is handed every `update` to keep its own time, so every one of them is written to on every frame; an entity that only handles `tick` is left alone until the world turns.
  - It stops while the game is paused, and starts again when it resumes.
  - `event` names the turn something else, such as `"generation"`. `fps` defaults to `Infinity`, a turn every frame.
  - `atFps` stays, for entities that each move at a rate of their own.

### Patch Changes

- Source files read top-down: the functions a module exports come first, and the helpers they use are defined below them. Modules import other files of their own package by relative path rather than by the package's name. Behaviour is unchanged.
- Updated dependencies
- Updated dependencies
  - @inglorious/store@12.0.0
  - @inglorious/utils@5.1.0

## 24.0.0

### Major Changes

- `fsm` and `scenes` move to `@inglorious/store`, and `mappings` moves into the input behaviors. The `behaviors/state-machine/` folder is gone.

  - `@inglorious/engine/behaviors/state-machine/fsm.js` becomes `@inglorious/store/fsm`.
  - `@inglorious/engine/behaviors/state-machine/scenes.js` becomes `@inglorious/store/scenes`.
  - `@inglorious/engine/behaviors/state-machine/mappings.js` becomes `@inglorious/engine/behaviors/input/mappings.js`.

  A game that imports `fsm` or `scenes` needs `@inglorious/store` among its own dependencies. Without a bundler, import them by their file paths, such as `@inglorious/store/behaviors/state-machine/fsm.js`, since an import map does not read a package's `exports`.

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.3.0

## 23.0.7

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.2.0

## 23.0.6

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.1.0

## 23.0.5

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.5
  - @inglorious/utils@5.0.0

## 23.0.4

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@11.0.4

## 23.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/store@11.0.3

## 23.0.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/store@11.0.2

## 23.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.1

## 23.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@11.0.0

## 22.0.0

### Minor Changes

- Use PascalCase for type names

### Patch Changes

- Updated dependencies
  - @inglorious/store@10.0.0
  - @inglorious/utils@3.8.0

## 21.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.6.0

## 20.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.3

## 20.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.2

## 20.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.1

## 20.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.5.0

## 19.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.4.0

## 18.0.1

### Patch Changes

- Decrease bundles size
- Updated dependencies
  - @inglorious/store@9.3.1
  - @inglorious/utils@3.7.3

## 18.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.3.0

## 17.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.2.0

## 16.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.1.0

## 15.0.1

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/store@9.0.1
  - @inglorious/utils@3.7.2

## 15.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@9.0.0

## 14.0.1

### Patch Changes

- Exclude tests from NPM package
- Updated dependencies
  - @inglorious/store@8.0.1
  - @inglorious/utils@3.7.1

## 14.0.0

### Patch Changes

- Notify lifecycle events as targeted
- Updated dependencies
  - @inglorious/store@8.0.0

## 13.0.4

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.4

## 13.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.3

## 13.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.2

## 13.0.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/store@7.1.1
  - @inglorious/utils@3.7.0

## 13.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@7.1.0

## 12.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.7.0
  - @inglorious/store@7.0.0

## 11.0.1

### Patch Changes

- Add directory info in every package.json
- Updated dependencies
  - @inglorious/store@6.2.1
  - @inglorious/utils@3.6.3

## 11.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.2.0

## 10.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.3

## 10.0.2

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.2

## 10.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.1.1

## 10.0.0

### Patch Changes

- Add real-time app example
- Turn devtools enhancer into a middleware
- Updated dependencies
- Updated dependencies
  - @inglorious/store@6.1.0

## 9.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.1

## 9.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/store@6.0.0

## 8.0.0

### Patch Changes

- Simplify behavior definition
- Updated dependencies
  - @inglorious/store@5.5.0

## 7.0.1

### Patch Changes

- Cleanup API augmentation with middlewares
- Updated dependencies
  - @inglorious/store@5.4.1

## 7.0.0

### Minor Changes

- Add eager mode by default on store

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.4.0
  - @inglorious/utils@3.6.2

## 6.0.0

### Minor Changes

- Enable eager mode by default on store

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.3.0

## 5.0.0

### Minor Changes

- Create react-store package

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.2.0
  - @inglorious/utils@3.6.1

## 4.0.0

### Minor Changes

- Move multiplayer middleware and devtools to store

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.1.0

## 3.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/store@5.0.1

## 3.0.0

### Minor Changes

- Add infinite scroll and more vector operations

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.6.0
  - @inglorious/store@5.0.0

## 2.2.0

### Minor Changes

- Support eager and lazy loading of images

### Patch Changes

- @inglorious/store@4.0.5
- @inglorious/utils@3.5.3

## 2.1.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.5.3
  - @inglorious/store@4.0.5

## 2.1.2

### Patch Changes

- Updated dependencies [84025bf]
  - @inglorious/utils@3.5.2
  - @inglorious/store@4.0.4

## 2.1.1

### Patch Changes

- Updated dependencies [9d76980]
  - @inglorious/utils@3.5.1
  - @inglorious/store@4.0.3
