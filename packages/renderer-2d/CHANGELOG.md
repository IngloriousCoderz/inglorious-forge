# @inglorious/renderer-2d

## 22.11.1

### Patch Changes

- Listen to the mouse and touch from the renderer's `create` rather than its `init`, so that they still work after a store reset

## 22.11.0

### Minor Changes

- Add a current, conservative transport and solid discs to `@inglorious/utils/physics`, `forEachNear` to the spatial index, and `zoomOn` to `@inglorious/renderer-2d`.

  - `physics/fluid.js`: `stepCurrent`, `pushCurrent` and `divergence`, a deterministic Stam-style current over a field grid that settles at rest or on a background current.
  - `physics/transport.js`: `measureFlow` and `transport`, carrying concentrations along a current without creating or losing any.
  - `physics/disc.js`: `separateDiscs`, pushing overlapping discs apart through the spatial index.
  - `data-structures/spatial-index.js`: `forEachNear`, visiting every point within a radius in a fixed order.
  - `renderer-2d/zoom.js`: `zoomOn`, a camera easing between a whole frame and a point close up.

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.14.0

## 22.10.0

### Minor Changes

- Add `form/card.js`: `cardLayout` and `cardButtons` place a card's buttons side by side, stacked as a menu or in a column, as entities ready for the engine's `button()` and `pressable()`; `veilOver` keeps clicks off the scene while the card is up; `renderCard` draws a plain card with its title and wrapped text.

## 22.9.1

### Patch Changes

- Give the canvas back as it was when a `render` throws, so one failed drawing no longer leaves every later frame shifted.

## 22.9.0

### Minor Changes

- Draw the world outside the store. The engine takes `renderers`, functions of the entities and the api that it calls once a frame's events are all handled, so nothing is copied for drawing and every frame shows the state its events left. renderer-2d's `createRenderer` hands the engine a renderer instead of a system, and `renderingSystem` is now `worldRenderer`.

### Patch Changes

- Updated dependencies
  - @inglorious/engine@24.19.0

## 22.8.1

### Patch Changes

- The rendering system reads the entities with `api.getEntities()`, so a store that copies on dispatch no longer copies every entity, however large, on every frame

## 22.8.0

### Minor Changes

- Tabular figures, from Out of the Goo's mockup, in `shapes/text.js`: `fillTabular(ctx, text, x, y)` draws each digit centred in a cell as wide as the font's widest digit, the rest as the font sets it, following `textAlign`, so a changing number keeps its width in any font (what CSS `font-variant-numeric: tabular-nums` does, which a canvas has no property for); `measureTabular(ctx, text)` measures it; a text entity takes `tabular: true`. The recording context of `test/canvas.js` now keeps `textAlign`.

## 22.7.0

### Minor Changes

- ASCII screens, from the Cyber Vikings hackathon game, in `text-grid.js`: `drawTextGrid(ctx, grid, { cellWidth, cellHeight, font, x, y })` draws a text grid (`@inglorious/utils/data-structures/text-grid.js`) standing on the entity's position, backgrounds merged into runs, each character centred in its cell, the fill set only when its colour changes; without a `font`, a monospace one measured to be exactly a cell wide, so box-drawing lines meet; `x`/`y` for a screen shake, rounded to whole pixels. `putParticles(grid, entity, layout, glyphs)` writes a particles entity into the grid as characters that step through `glyphs` as they age. The recording context of `test/canvas.js` now keeps `font` and answers `measureText` (letters half as wide as the font is tall).

## 22.6.0

### Minor Changes

- Film rendering in `film.js`, for `@inglorious/engine/behaviors/film.js`: `renderFilm` draws the shot on screen over black, covering its frame like CSS `object-fit: cover`, pushing in on the entity's `focus` and fading through the cuts; `renderTitleCard` draws a title card's title and subtitle over a translucent band; `drawShot(ctx, image, width, height, zoom, focus)` draws one picture that way for a render of your own. `isReady(image)` from `image/image.js` is exported.

## 22.5.0

### Minor Changes

- Modules are grouped by family, and their import paths follow. **Breaking**, released as a minor on purpose (the package has a single user). Only the entry (`index.js`, `createRenderer`) stays at the root. Change imports as follows:
  - `text.js` → `shapes/text.js`, next to `circle` and `rectangle`
  - `batch.js`, `glow.js`, `layer.js`, `particles.js` → `crowds/*` (helpers for drawing a crowd in one `render`, and the particle pool's renderer)
  - `camera.js`, `character.js`, `fps.js`, `mouse.js` → `debug/*` (dev overlays and stand-ins)
  - `rendering-behavior.js`, `rendering-system.js`, `absolute-position.js`, `infinite-loop.js`, `coordinates.js` → `system/*` (what `createRenderer` wires together)
  - Unchanged: the entry, `image/*`, `shapes/circle.js`, `shapes/rectangle.js`, `form/*`, `test/*`.
- Pixel art written as text, from the AGAIN and edge_case hackathon games, in `image/pixels.js`: `pixelSheet(frames, palette, scale)` bakes frames side by side into a sprite sheet (`{ surface, imageSize, tileSize }`, frame `i` as tile `i`, smaller frames standing on the bottom of their tile, centred) for `renderSprite` once the surface is given to `Images.set`; `pixelSprite(rows, palette, scale)` paints one picture on a surface of its own for `drawImage`; `paintPixels(ctx, rows, palette, x, y, scale)` paints into any context. One `fillRect` per run of colour, painted once, instead of one per pixel on every frame.

## 22.4.0

### Minor Changes

- Helpers for drawing crowds cheaply, from the SWARM hackathon game: `prerender(width, height, paint)` in `layer.js` paints a background once on an offscreen surface for one `drawImage` per frame (`createSurface` for the blank surface); `drawGlow(ctx, x, y, radius, color, opacity)` in `glow.js` draws a soft halo from a sprite cached per context, colour and whole-pixel radius, inside `additively(ctx, draw)` so halos add up where they overlap (`glowSprite` returns the sprite); `drawBatched(ctx, items, styleOf, trace)` in `batch.js` draws a crowd with one path per style instead of one per member, taking an array or a pool's count, with `circle(ctx, x, y, radius)` to trace circles as separate subpaths.

## 22.3.0

### Minor Changes

- Particles are a crowd in one entity instead of one pooled entity each, and the entity pool middleware is gone. `createParticles({ id, capacity, image, size, layer })` makes a `Particles` entity holding a typed-array pool (`entity.particles`, from `@inglorious/utils/data-structures/pool.js`); `particles()` moves and fades its particles and takes bursts; `emitBurst(api, { into, ... })` sends a burst to the entity with that id, and `burst(entity, params)` adds one directly. A burst no longer carries `size`, `layer`, `image` or `type`: they belong to the entity. `renderParticles` in `@inglorious/renderer-2d/particles.js` draws them, tinting the image or filling squares. Removed: the `spawn` and `despawn` events, `api.getAllActivePoolEntities`, `api.findCollision` (import `findCollision` from `@inglorious/engine/collision/detection.js`), `getEntityPoolsStats`, `game.pooled` in `@inglorious/engine/test`, and the `particle()` behaviour. Short-lived entities are `add`ed and `remove`d; crowds handled as a whole go in a pool.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/engine@24.6.0
  - @inglorious/utils@5.7.0

## 22.2.0

### Minor Changes

- `renderButton` has a new look: outlined in its `color` and tinted with it, faintly at rest, more while hovered and most while pressed, with a bold label and an optional `backgroundColor` underneath (it used to ignore `backgroundColor` and turn black or white)
- `renderSystemCursor` shows the mouse's `cursor` as the system's own cursor on the canvas instead of drawing one: it follows the hand without a frame's delay and keeps the size and shape the player chose
- `renderText` wraps lines at `maxWidth`, or with `fit` shrinks the text until it fits (no smaller than `minSize`), and takes a `weight` such as `"bold"`; `wrapLines` is exported for renderers that lay text out themselves

### Patch Changes

- What the pointer lands on is what is drawn on top: `findCollision` now looks in the reverse of the drawing order, by `layer` first, instead of by position alone, so a button over a full-screen veil is found before the veil. The order is shared as `drawOrder` in `@inglorious/engine/core/draw-order.js`, which `renderer-2d` draws by
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/engine@24.5.0

## 22.1.1

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance
- Updated dependencies [f864aa1]
  - @inglorious/engine@24.2.1
  - @inglorious/utils@5.4.3

## 22.1.0

### Minor Changes

- Ship TypeScript types for every module of the engine and the 2D renderer, with the shared ones (`GameConfig`, `GameEntity`, `Entity`, `GameApi`, `GameType`, `Handler`, `Render`) in `@inglorious/engine`. The `ts` and `its` game templates use them in place of declaring the packages as untyped

### Patch Changes

- Fix a stick's axis moving at full speed one way whichever way it was pushed, `bouncy` never bouncing on `land`, `flip` never turning at the bounds, and `renderTilemap` drawing every tile from the top-left of the sheet. `rotate` by no angle, and so `fromAngle(0)`, returns a new vector rather than `UNIT_VECTOR` itself, and `applyGravity` returns its position as a vector
- Updated dependencies
- Updated dependencies
  - @inglorious/engine@24.2.0
  - @inglorious/utils@5.4.2

## 22.0.13

### Patch Changes

- Publish internal dependencies and peer dependencies as caret ranges instead of exact versions, and stop also listing peer dependencies as regular dependencies, so upgrading one package no longer causes version mismatches or duplicate installs
- Updated dependencies
  - @inglorious/engine@24.1.3

## 22.0.12

### Patch Changes

- Updated dependencies
  - @inglorious/engine@24.1.2

## 22.0.11

### Patch Changes

- Relative imports name the file they import, so the entity pool middleware and the 2D renderer load in Node without a bundler.
- Updated dependencies
  - @inglorious/engine@24.1.1
  - @inglorious/utils@5.1.0

## 22.0.10

### Patch Changes

- The packages lint clean, with no warnings. `@inglorious/jsx` and `@inglorious/babel-preset-inglorious-script` are linted for the first time. Behaviour is unchanged.
- @inglorious/engine@24.1.0
  - @inglorious/utils@5.1.0

## 22.0.9

### Patch Changes

- Source files read top-down: the functions a module exports come first, and the helpers they use are defined below them. Modules import other files of their own package by relative path rather than by the package's name. Behaviour is unchanged.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @inglorious/utils@5.1.0
  - @inglorious/engine@24.1.0

## 22.0.8

### Patch Changes

- Updated dependencies
  - @inglorious/engine@24.0.0

## 22.0.7

### Patch Changes

- @inglorious/engine@23.0.7

## 22.0.6

### Patch Changes

- @inglorious/engine@23.0.6

## 22.0.5

### Patch Changes

- @inglorious/engine@23.0.5
  - @inglorious/utils@5.0.0

## 22.0.4

### Patch Changes

- @inglorious/engine@23.0.4

## 22.0.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@5.0.0
  - @inglorious/engine@23.0.3

## 22.0.2

### Patch Changes

- Provide shortcut paths to common utils functions
- Updated dependencies
  - @inglorious/utils@4.0.0
  - @inglorious/engine@23.0.2

## 22.0.1

### Patch Changes

- @inglorious/engine@23.0.1

## 22.0.0

### Patch Changes

- @inglorious/engine@23.0.0

## 21.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/engine@22.0.0
  - @inglorious/utils@3.8.0

## 20.0.0

### Patch Changes

- @inglorious/engine@21.0.0

## 19.0.3

### Patch Changes

- @inglorious/engine@20.0.3

## 19.0.2

### Patch Changes

- @inglorious/engine@20.0.2

## 19.0.1

### Patch Changes

- @inglorious/engine@20.0.1

## 19.0.0

### Patch Changes

- @inglorious/engine@20.0.0

## 18.0.0

### Patch Changes

- @inglorious/engine@19.0.0

## 17.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/engine@18.0.1
  - @inglorious/utils@3.7.3

## 17.0.0

### Patch Changes

- @inglorious/engine@18.0.0

## 16.0.0

### Patch Changes

- @inglorious/engine@17.0.0

## 15.0.0

### Patch Changes

- @inglorious/engine@16.0.0

## 14.0.1

### Patch Changes

- Add TSX web todomvc example
- Updated dependencies
  - @inglorious/engine@15.0.1
  - @inglorious/utils@3.7.2

## 14.0.0

### Patch Changes

- @inglorious/engine@15.0.0

## 13.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/engine@14.0.1
  - @inglorious/utils@3.7.1

## 13.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/engine@14.0.0

## 12.0.4

### Patch Changes

- @inglorious/engine@13.0.4

## 12.0.3

### Patch Changes

- @inglorious/engine@13.0.3

## 12.0.2

### Patch Changes

- @inglorious/engine@13.0.2

## 12.0.1

### Patch Changes

- @inglorious/engine@13.0.1
- @inglorious/utils@3.7.0

## 12.0.0

### Patch Changes

- @inglorious/engine@13.0.0

## 11.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.7.0
  - @inglorious/engine@12.0.0

## 10.0.1

### Patch Changes

- Add directory info in every package.json
- Updated dependencies
  - @inglorious/engine@11.0.1
  - @inglorious/utils@3.6.3

## 10.0.0

### Patch Changes

- @inglorious/engine@11.0.0

## 9.0.3

### Patch Changes

- @inglorious/engine@10.0.3

## 9.0.2

### Patch Changes

- @inglorious/engine@10.0.2

## 9.0.1

### Patch Changes

- @inglorious/engine@10.0.1

## 9.0.0

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @inglorious/engine@10.0.0

## 8.0.1

### Patch Changes

- @inglorious/engine@9.0.1

## 8.0.0

### Patch Changes

- @inglorious/engine@9.0.0

## 7.0.0

### Patch Changes

- Simplify behavior definition
- Updated dependencies
  - @inglorious/engine@8.0.0

## 6.0.1

### Patch Changes

- Updated dependencies
  - @inglorious/engine@7.0.1

## 6.0.0

### Patch Changes

- Add eager mode by default on store
- Updated dependencies
  - @inglorious/engine@7.0.0
  - @inglorious/utils@3.6.2

## 5.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/engine@6.0.0

## 4.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/engine@5.0.0
  - @inglorious/utils@3.6.1

## 3.0.0

### Patch Changes

- Updated dependencies
  - @inglorious/engine@4.0.0

## 2.0.1

### Patch Changes

- @inglorious/engine@3.0.1

## 2.0.0

### Minor Changes

- Add infinite scroll and more vector operations

### Patch Changes

- Updated dependencies
  - @inglorious/engine@3.0.0
  - @inglorious/utils@3.6.0

## 1.0.0

### Patch Changes

- Support eager and lazy loading of images
- Updated dependencies
  - @inglorious/engine@2.2.0
  - @inglorious/utils@3.5.3

## 0.8.3

### Patch Changes

- Updated dependencies
  - @inglorious/utils@3.5.3
  - @inglorious/engine@2.1.3

## 0.8.2

### Patch Changes

- Updated dependencies [84025bf]
  - @inglorious/utils@3.5.2
  - @inglorious/engine@2.1.2

## 0.8.1

### Patch Changes

- Updated dependencies [9d76980]
  - @inglorious/utils@3.5.1
  - @inglorious/engine@2.1.1
