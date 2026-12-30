---
name: engine
description: "@inglorious/engine: 2D game loop on @inglorious/store - y-up coordinates, anchors, update/deltaTime, pause/quit, scenes and mappings, images, sprites, audio, particles and crowds, collision, IngloriousScript."
---

# @inglorious/engine

Testing: [engine-best-practices](../engine-best-practices/SKILL.md). Events, fsm, scenes, patch: [store](../store/SKILL.md).

`@inglorious/store` is a peer dependency: list it in the game's `package.json` next to the engine (`pnpm add @inglorious/engine @inglorious/store @inglorious/renderer-2d`). The engine creates the store; the game imports `fsm`, `scenes` and `patch` from the same copy.

Import from subpaths, never the package root: `@inglorious/engine` has no code at its root, only types (`import type { ... }`). `createGame` comes from `@inglorious/engine/test.js`, `Engine` from `@inglorious/engine/core/engine.js`; each module's path is its file under `src/`.

```javascript
import { Engine } from "@inglorious/engine/core/engine.js";
import { createRenderer } from "@inglorious/renderer-2d";

const engine = new Engine(createRenderer(canvas), { types, entities, systems });
await engine.init();
engine.start(); // stop(), getState()
```

## Coordinates

- World is y-up: `position` `[x, y, z]`, `y = 0` is the floor, gravity subtracts. `z` is depth, also up. renderer-2d draws `canvasY = viewportHeight - y - z`. Keep 2D games at `z = 0`.
- `size` is `[width, height, depth]`.
- `anchor` places sprite, shapes and collisions together; counts from left/bottom; default center. Use the named ones, never number pairs:

```javascript
import { BOTTOM_LEFT, TOP_LEFT } from "@inglorious/engine/physics/anchor.js";
// TOP_LEFT, TOP_CENTER, TOP_RIGHT, LEFT, CENTER, RIGHT, BOTTOM_LEFT, BOTTOM_CENTER, BOTTOM_RIGHT
```

Set it on the entity, not on `image`. A collision shape may have its own `anchor`.

## Events

- Built-ins: `update` (deltaTime in seconds), `add`, `remove`, `pause`, `resume`, `quit`, `stateChange`.
- Game events are broadcast and name their subject: `playerJump`, `enemyDestroy`.
- Notified events are queued for the next pass. A pass sees the world as it was before it: be told a change and keep your own count (`remove` → `bricksLeft -= 1`), don't re-query.
- `create`/`destroy` reach only their entity; `add`/`remove` broadcast. Release in `destroy` whatever `create` took (DOM listeners).
- `stateChange` listeners check `entityId`.
- An entity whose `type` isn't declared is an error (with a suggestion).
- Always scale by `deltaTime`. The loop caps it at 0.25 s (or one interval of a slower `fixed` loop), so a tab back from the background does not jump; no cap of your own needed.

## Pause and quit

- `pause`/`resume`, or `pauseToggle` for one key or button (the `game` entity's own: it sends whichever is due, reading `paused`). `update` stops; other events flow; `updatesWhilePaused: true` on overlays.
- A cutscene over a paused world: a state on the `game` entity (with `updatesWhilePaused: true`) whose `update` adds up `deltaTime`, and `phaseAt(phases, time)` from `animation/timeline.js` saying where it is: `phases` names each phase's seconds in order (`{ closeIn: 1, act: 2, pullBack: 1 }`), the answer is `{ name, progress, isDone }`; `durationOf(phases)` is the whole. Ease a phase's `progress` with a curve from utils `math/easing.js` (`easeInOutCubic`, `smoothstep`…) before `lerp`.
- A hidden page (another tab, a minimised window): the game hears `visibilityChange` with the document's `visibilityState` (`"hidden"` at once, `"visible"` when it comes back), and the time away is not played; nothing pauses by itself. Pause or open a menu on it if the game wants; `Audio` goes quiet while hidden on its own.
- `quit` needs no handler (map `Escape: "quit"`); a state may define its own `quit` to override. The frame finishes, then the loop stops for good. Not sent over multiplayer.

## Screens

```javascript
import { mappings } from "@inglorious/engine/behaviors/input/mappings.js";
import { fsm } from "@inglorious/store/fsm";
import { scenes } from "@inglorious/store/scenes";

const types = {
  Game: [
    scenes({
      menu: () => [createTitleEntity()],
      play: (entity) => [...createPlayScene((entity.world ??= createWorld()))],
    }),
    mappings({
      menu: { ArrowUp: "moveItemUp", Enter: "choose" },
      play: { ArrowLeft: "moveLeft", Btn14: "moveLeft", Axis0: "moveLeftRight", Space: "fire" },
      credits: {}, // deaf on purpose
    }),
    fsm({ menu: { choose: (entity) => { entity.state = "play"; } }, play: {} }),
  ],
};
```

- `scenes` only touches the difference between states (by id, `isDeepEqual`); shared entities survive. Hold expensive things on the entity.
- `mappings`: one table for keys, buttons and axes per state; unmapped states are deaf; applied on `create` and `stateChange` via `mappingChange`.
- Actions carry no target: every type handling `moveLeft` answers it. Over multiplayer, give each player's entity its `playerId` (add it on `sessionStart`): movement handlers and `jump` then ignore other players' input (events are stamped with the sender); use `isOwnInput(entity, payload)` from `behaviors/controls/event-handlers.js` in your own input handlers. (Engine 24.18+)
- Decorators replacing `create`/`stateChange` must call `type.create?.(...)` / `type.stateChange?.(...)`, or scenes break silently.

## Images and audio

```javascript
const entities = {
  images: { type: "Images", images: { breakout: { url: "/images/breakout.png" } } },
  audio: { type: "Audio", sounds: { paddleHit: { url: "/sounds/paddle-hit.wav" }, music: { url: "/sounds/music.mp3", loop: true, volume: 0.25, stream: true } } },
};
```

- Sounds are played by the Audio type's own handlers, answering what happened: `Audio: { start(entity) { playSound(entity, "music") }, ballPaddleHit(entity) { playSound(entity, "paddleHit") } }`, with `playSound`/`stopSound` from `behaviors/audio.js`. There is no `soundPlay` event. The game's `Audio` handlers are added to the engine's `audio()`; don't name one `create`, `init`, `stop`, `destroy`, `visibilityChange`, `audioVolumeChange` or `audioMutedChange` (it would replace the engine's) unless it is a decorator calling `type.<event>?.(...)`.
- Short sounds are decoded whole and can overlap: playing one again doesn't cut the copy still playing; `stopSound` stops every copy. A looping sound played again starts over. Music takes `stream: true`: it plays from an `<audio>` element as it downloads instead of being decoded whole (tens of MB, and the start waits for it).
- Before the player's first tap or key, browsers keep sound off: one-shots asked for then are dropped, looping sounds start with the first gesture. A hidden page goes quiet on its own.
- Each Audio entity has its own sounds, volume and mute (music and effects as two entities, one slider each); one added while the game runs loads its sounds on `create`.
- Settings: the Audio entity's `volume` (0 to 1, default 1) and `muted` apply to every sound; change them with `api.notify("audioVolumeChange", 0.5)` and `api.notify("audioMutedChange", true)`.

- Declare assets in config, not the document (stories have no document). Preload with `<link rel="preload">` if wanted. An `image.src` on an entity loads on first draw.
- Frames: `image` `{ id, src, imageSize (whole sheet), tileSize (default whole), x, y (pixels), frameSize }`. Uniform grids: `renderSprite` with tile indices. Frame-by-number helpers belong in the game.
- Pixel art as text (rows of characters, a palette to CSS colours, `.` transparent): `pixelSheet(frames, palette, scale)` from `@inglorious/renderer-2d/image/pixels.js` bakes frames side by side → `{ surface, imageSize, tileSize }`; `api.getType("Images").set(id, surface)` in `create`/`init`, then a normal `renderSprite` sprite naming that id (frame `i` = tile `i`). `pixelSprite(rows, palette, scale)` for one `drawImage`-able surface; `paintPixels(ctx, rows, palette, x, y, scale)` into a `prerender`. Bake at the final `scale`, or set `pixelated` on the game, or it blurs. Never put a surface in an entity (the store can't clone it).
- ASCII screens: compose a text grid (`@inglorious/utils/data-structures/text-grid.js`: `putText`, `putBox`, `bar`...) in a `render`, kept in a module constant outside the store (cleared and rewritten each frame), then `drawTextGrid(ctx, grid, { cellWidth, cellHeight, x, y })` from `@inglorious/renderer-2d/text-grid.js`: bottom left on the entity's position (`v(0, 0, 0)` fills the game), font measured to a cell's width unless given, `x`/`y` for shake. Cells 1:2 (10x20) make box lines meet. `putParticles(grid, particlesEntity, layout, "#*+·")` turns a particles entity into glyphs that change with age.
- A camera closing in on a point and pulling back (a spotlight, a cut-in): `zoomOn(ctx, game.size, point, zoom, closeness)` from `@inglorious/renderer-2d/zoom.js`, between `save`/`restore` before drawing; `closeness` 0 shows the whole frame, 1 puts `point` mid-frame `zoom` times larger, eased with smoothstep in between, so grow it evenly with time.
- Mirroring: `flippedHorizontally(16)`, `flippedVertically(4)` from `@inglorious/renderer-2d/image/flags.js`.
- A sprite part that lags behind: put `secondaryMotion({ stiffness, damping, maxAngle })` from `@inglorious/engine/behaviors/secondary-motion.js` after the behavior that sets `entity.acceleration` in world space (the dynamic controls do, the kinematic ones don't). Horizontal acceleration tips an upright part the other way. Between `ctx.save()` and `ctx.restore()`, rotate by `entity.secondary.angle` (radians) at the joint and draw just that part.
- `tint` (multiplied, cached) on images; `color` only for `renderText`/`renderRectangle`.
- Text: position is the line's top edge; `baseline: "middle"` etc.
- Numbers that change (score, timer, counter): `tabular: true` on a text entity, or `fillTabular(ctx, text, x, y)`/`measureTabular` from `@inglorious/renderer-2d/shapes/text.js`, digits in equal cells in any font (canvas has no `font-variant-numeric`); no monospace font needed.

## Particles

All particles of one look are one entity holding a typed-array pool (`entity.particles`), not one entity each.

```javascript
import { burst, createParticles, particles } from "@inglorious/engine/behaviors/particles.js";
import { renderParticles } from "@inglorious/renderer-2d/crowds/particles.js";

types: {
  Debris: [{ render: renderParticles }, particles(), {
    brickHit(entity, { id }, api) {
      const brick = api.getEntity(id);
      burst(entity, {
        count: 64, position: brick.position, spread: v(10, 10, 0), lifetime: [0.5, 1],
        tint: "rgb(99, 155, 255)", acceleration: [v(-15, -80, 0), v(15, 0, 0)], velocity, opacity,
      });
    },
  }],
},
entities: {
  debris: createParticles({ id: "debris", type: "Debris", capacity: 1024, size: v(8, 8, 0),
    layer: LAYER_PARTICLE, image: { id: "particle", imageSize: [8, 8] } }), // no image: squares of `size`
},
```

- Nothing sends a burst: the game broadcasts what happened (`brickHit`), and the particles type answers it with `burst(entity, params)` on its own pool. There is no `particlesBurst` event.
- Look (`image`, `size`, `layer`, `anchor`) is per entity; per burst: position, spread, velocity, acceleration (drawn per axis between two corners; y-up, negative falls), lifetime range, opacity (fades to 0 over the life), tint. Another look → another particles entity with its own type.
- Bursts past `capacity` emit what fits. Read in tests: `game.entity("debris").particles.count`, `.x[i]`, `.life[i]`; colour is `entity.tints[pool.tint[i]]`; `particleOpacity(pool, i)`.
- Drawing a crowd in one `render` (renderer-2d, canvas coordinates, flip `y`): `prerender(w, h, paint)` (`crowds/layer.js`) paints a static background once, keep it in a closure and `drawImage` it each frame; `drawGlow(ctx, x, y, radius, color, opacity)` inside `additively(ctx, draw)` (`crowds/glow.js`) for cached additive halos, never `shadowBlur`; `drawBatched(ctx, items, styleOf, trace)` (`crowds/batch.js`) for one path per style, `styleOf` returning shared style constants (`{ fill, stroke, lineWidth, alpha, dash, composite }`), `trace` calling `circle(ctx, x, y, r)`/`lineTo` without `beginPath`; `items` can be a pool's count.

## Effects

Effects go through the store like everything else. Events say what happened (`ballPaddleHit`, `brickHit`), never what to do about it (no `soundPlay`, no `burst` event): each effect entity answers the events it cares about in its own type, the Audio with `playSound`, a particles entity with `burst`, the camera with a shake. Never play sound, draw or touch the DOM from another entity's handler, and never keep a second channel beside the store (module-level queues, callbacks, subscriptions): replays, tests and multiplayer see only events.

The one gap is code with no `api`: a simulation in plain JS on typed arrays, deep in its own functions. It records what happened as data in its state (`world.events.push({ kind: "birth", x, y })`) and calls nothing. The handler that runs it (`update`, or `tick` under the `ticks` system) empties the list, runs the turn, and notifies an event for each entry (`api.notify("bondForm", { x, y })`). The list is only a bridge to that handler, never read anywhere else. Then a seeded world stays deterministic, a replay (`recorded()`) plays the effects again, and tests read them (`game.playedSounds`, particle counts). State kept only for looks (trails, eased values) lives in an entity too, changed by those events.

Film grammar for story games (`@inglorious/engine/behaviors/film.js`, drawn by `@inglorious/renderer-2d/film.js`): a `createFilm({ size, focus, layer })` entity with `[{ render: renderFilm }, film(), handlers]` shows one still per shot (an image id, `null` = black), each pushing in slowly; its handlers call `cut(entity, shot)` to change shot through black (no `cut` event). `createTitleCard({ position, size, font, color, shade })` with `[{ render: renderTitleCard }, titleCard(), handlers]` and `showTitleCard(entity, title, subtitle)` for "Life #3"-style cards, a separate entity layered above the world. Things drawn over the shot fade with it by multiplying their opacity by `1 - filmBlack(film)`; a fancier card reads `titleCardOpacity`. `focus` (fractions of the frame, y up) is the point the push-in closes on and that the cover-cropped picture keeps in place.

## Crowds

Entities are for what is addressed one at a time (behaviours, events, collisions, ids). A crowd handled only as a whole (swarm, bullets without behaviours, board cells) goes in one entity as a pool: `createPool` / `addTo` / `removeFrom` from `@inglorious/utils/data-structures/pool.js` (see the utils skill). The entity updates it in a loop (from last to first when removing) and draws it in one `render`. Typed arrays survive the config merge and the store. The engine runs the store with `updateStrategy: "copy-on-dispatch"` (each entity deep-copied before an event changes it, no proxy), so a big plain world in one entity is cheap (300 organisms: 0.6 ms a frame, 14 ms through a draft proxy) and past states keep their crowds; don't box the world in a class to dodge the proxy. Each entity a handler is given is copied whole, so a large plain object (a 10,000-tile map: ~0.8 ms) in an entity that answers `update` is copied every frame: make it a typed array (copied in one block), keep it in an entity without `update`, or, if it never changes, out of the state. Keep DOM nodes and non-cloneable instances out of the state (module scope or a behaviour's closure). `updateStrategy: "structural-sharing"` at the top of the config brings back the proxy. There is no entity pooling: short-lived entities are `add`ed (with a unique `id`) and `remove`d.

## Steering

Movement AI after Millington's *AI for Games* (chapter 3) in `@inglorious/engine/ai/movement/`: `kinematic/` sets velocity directly, `dynamic/` accelerates. Each dynamic behavior has an `…Steering` function returning `{ linear, angular }` (or `null`: nothing to ask) and an integrating twin (`seek(entity, target, dt)` = `integrate(entity, seekSteering(entity, target), dt)`), merged into the entity: `merge(entity, arrive(entity, target, dt))`. To combine behaviors, blend steerings, then integrate once (`dynamic/steering.js`): `blend(entity, [[separationSteering(entity, neighbors), 2], [cohesionSteering(entity, neighbors), 1], [alignmentSteering(entity, neighbors), 1]])` caps at `maxAcceleration`; `prioritize([avoidWallsSteering(entity, game.size), flocking])` takes the first that asks for something. The game picks the neighbors (a spatial index, a pool). `wanderSteering(entity, { rng })` takes a seeded `createRng` for determinism. Choosing what to do: `chooseByUtility` from `@inglorious/utils/algorithms/utility.js` into an `fsm` state.

## Collision

- `collisions: { hitbox: { shape: "rectangle" } }` or `solid: true` (a rectangle of `size`; never implied by `size`).
- `findCollision(entity, api.getEntities(), group?)` from `@inglorious/engine/collision/detection.js`.

## Buttons, dragging, recording, the address

- `button()` + `pressable()` (`behaviors/ui/button.js`): a button pressed by mouse or finger (give it `hitbox` and `touch` collisions); `pressable()` notifies its `event` with its `payload` (`{ type: "Button", event: "levelPlay", payload: 3 }`). Draw it with renderer-2d's `renderButton`. A card with buttons (a title card, a menu): renderer-2d's `form/card.js`, `cardButtons(card, buttons, type)` makes the buttons as entities placed side by side, stacked (`stack`) or in a `column`, `veilOver(size)` the collisions of a veil that keeps clicks off the scene, `renderCard` a plain panel with title and wrapped text.
- `sceneDrag()` (`behaviors/input/scene-drag.js`), last in the type: a drag across the scene, mouse or first finger alike. It keeps `pointer` and `dragging` and calls the type's `sceneDrag(entity, { from, to }, api)` on each move, plus `sceneDragStart`/`sceneDragEnd` if defined.
- `recorded(options)` (`behaviors/recorded.js`), last in the type: records an entity holding a deterministic simulation (seeded `createRng`, turned on fixed ticks) as how each run started and the input at each turn, saves it as JSON on `recordingSave` and plays it back on `replayLoad` (a dropped file: `onDroppedJSON` + `engine.notify`), notifying `replayStart`. The game says what its turn, state, start and input are through the options. With `storageKey` the session is also kept in local storage and carried on when the page opens again. The recorder underneath is `createRecorder`/`isSession` in `core/recorder.js`.
- `core/address.js` keeps what is being played in the page's address so a reload keeps it: `pageInAddress`, `choiceInAddress(name, choices, fallback)`, `countInAddress(name, fallback)` read it; `noteInAddress`/`notePageInAddress` write it with `replaceState`, leaving a page served from a file alone.

## Multiplayer

Players sharing a game: [server](../server/SKILL.md), never a WebSocket of your own. The engine adds the client middleware when the `game` entity has `multiplayer`; the server runs the same `types` and `entities`.

```javascript
// game.js, shared
entities.game.multiplayer = { whitelist: ["cardPlay"] };
export default { types, entities, systems };

// server.js
import { createServer } from "@inglorious/server";
import game from "./game.js";
await createServer({ game, acceptedEvents: ["cardPlay"] }).listen(3000);
```

Give each player's entity its `playerId` (see Screens). Phones as controllers of a projector: relay mode, the projector's game with `multiplayer: { role: "host", hostKey }`.

## Systems

`systems: [{ update(entities, deltaTime, api) {...} }]` run after entity handlers and change many entities at once (physics, a clock). Each entity a system reaches is copied, ready to be written.

`renderers: [(entities, api) => {...}]` draw once a frame's events are all handled, from the state they left, outside the store: nothing is copied for them. renderer-2d's `createRenderer(canvas)` adds the one that calls each type's `render`.

## TypeScript

- Engine and renderer-2d ship types per module (`@inglorious/engine/behaviors/physics/clamped.js`); shared ones from `@inglorious/engine`: `GameConfig`, `GameEntity` (the `game` entity), `Entity`, `GameApi`, `GameType<E>`, `Handler<E, Payload>`, `UpdateHandler<E>`, `Render<E>`. Never `declare module "@inglorious/engine/*"`.
- Entities extend the renderer's: `CircleEntity`, `RectangleEntity`, `TextEntity` (font `size: number`), `ImageEntity`. Config: `export default { ... } satisfies GameConfig`. Tests: `game.entity<PlayerEntity>("player")`.
- IngloriousScript operators need `// @ts-expect-error` on the line.

## IngloriousScript

With `babel-plugin-inglorious-script` only: `(position + velocity * dt) % worldSize` instead of `mod(add(position, scale(velocity, dt)), worldSize)` from `@inglorious/utils/math/vector.js`.
