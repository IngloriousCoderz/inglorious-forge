# @inglorious/utils

## 5.16.0

### Minor Changes

- 2bebfef: Add `applySpring` in `@inglorious/utils/physics/spring.js` to advance a damped spring and return its position and velocity.

## 5.15.1

### Patch Changes

- Fix `median` sorting its numbers as strings, which gave wrong results when they had different numbers of digits: `median(9, 10, 100)` returned 100 instead of 10.

## 5.15.0

### Minor Changes

- `escapeHTML` in `@inglorious/utils/data-structures/string.js`, which SSX now uses for its pages

## 5.14.1

### Patch Changes

- `separateDiscs` does nothing when there are no discs or the largest radius is 0, instead of building a spatial index with buckets of size 0.

## 5.14.0

### Minor Changes

- Add a current, conservative transport and solid discs to `@inglorious/utils/physics`, `forEachNear` to the spatial index, and `zoomOn` to `@inglorious/renderer-2d`.

  - `physics/fluid.js`: `stepCurrent`, `pushCurrent` and `divergence`, a deterministic Stam-style current over a field grid that settles at rest or on a background current.
  - `physics/transport.js`: `measureFlow` and `transport`, carrying concentrations along a current without creating or losing any.
  - `physics/disc.js`: `separateDiscs`, pushing overlapping discs apart through the spatial index.
  - `data-structures/spatial-index.js`: `forEachNear`, visiting every point within a radius in a fixed order.
  - `renderer-2d/zoom.js`: `zoomOn`, a camera easing between a whole frame and a point close up.

## 5.13.0

### Minor Changes

- Add `data-structures/text-grid.js`, a screen of coloured characters as plain data (from the Cyber Vikings hackathon game): `createTextGrid(columns, rows, color)`, `clearTextGrid`, `putChar(grid, column, row, char, style)` (rounded positions, cells outside ignored), `cellAt`, `putText` (one code point per cell, `align` left, center or right), `fillCells`, `putBox` (`single`, `double`, `heavy`, `round` or six characters of one's own, in `BORDERS`), `bar(width, fraction, full, empty)` and `textGridLines` for tests and terminals. A style is `{ color, background }`; a cell keeps its background unless the style has one. Drawn on a canvas by `@inglorious/renderer-2d/text-grid.js`.

## 5.12.0

### Minor Changes

- Add `chooseByUtility(scores)` (`algorithms/utility.js`): the option with the highest score (`{ wander: 0.25, flee: enemy ? 0.8 : 0 }` → `"flee"`), first listed on a tie, to pick an entity's next `fsm` state by utility.

## 5.11.0

### Minor Changes

- Add `pixelRuns(rows, palette)` (`data-structures/pixels.js`), which reads pixel art written as text (one string per row, one character per pixel, a palette from characters to colours) into runs of colour, `{ width, height, runs: [{ x, y, length, color }] }`. `.`, spaces and characters mapped to `null` are transparent; a character the palette lacks throws, naming where it is. The shared reader behind `@inglorious/renderer-2d/image/pixels.js` and `@inglorious/web/rendering/pixel-sprite`.

## 5.10.0

### Minor Changes

- Add `phaseAt` and `durationOf` (`animation/timeline.js`), to script a cutscene as named phases in order, and `math/easing.js`: the easing curves of easings.net (`easeIn`, `easeOut` and `easeInOut` for Sine, Quad, Cubic, Quart, Quint, Expo, Circ, Back, Elastic and Bounce), `linear`, `smoothstep`, `smootherstep`, and `flip` and `inOut` to make the other halves of a curve of one's own, to feed to `lerp`

## 5.9.0

### Minor Changes

- `createRecorder` and `isSession` move from `@inglorious/utils/data-structures/recorder.js` to `@inglorious/engine/core/recorder.js`, next to the `recorded()` behavior that uses them: recording a deterministic simulation turn by turn is a game's concern, and utils keeps to helpers any app could use

## 5.8.0

### Minor Changes

- Record and replay deterministic simulations: `createRecorder` and `isSession` in `data-structures/recorder.js` (runs with their inputs by turn, played back with a check that each ends where it did), `fingerprint` in `data-structures/object.js` (a hash of everything in a value), and `saveJSON` and `onDroppedJSON` in `files.js` (a JSON file downloaded, or dropped on the page)

## 5.7.0

### Minor Changes

- Add three data structures for simulations with thousands of things, all built on typed arrays. `data-structures/pool.js` keeps a crowd as one typed array per property: `createPool(capacity, schema)`, where a property may take several slots per thing (`stride`) or start at a value other than 0 (`fill`); `addTo(pool)` adds a thing with every slot reset, and `removeFrom(pool, index)` moves the last thing into its place and returns the index it had, so references can follow. The pool is a plain object, so `structuredClone` and the store copy it. `data-structures/spatial-index.js` finds the points near a point without comparing every pair: `indexPoints` sorts points into square buckets, reusing the buffers of a `createSpatialIndex()`, and `countNear` and `findNear` only look at the buckets a circle touches. `data-structures/scratch.js` hands out typed arrays reused from one call to the next, to spare the garbage collector.

## 5.6.0

### Minor Changes

- Add `data-structures/field.js`, for a number that varies smoothly over an area (heat, a current, a scent): `createGrid(width, depth, columns)` lays square cells over it, `createField` stores one value per cell in a `Float64Array`, `sample(field, grid, x, z)` reads any point by bilinear interpolation, and `cellsInCircle` gives the cells a brush or a source covers, weighted from its centre. Add `split(segment, maxLength)` to `math/segment.js`, which cuts a segment into equal pieces, to spread an effect evenly along a drag.

## 5.5.0

### Minor Changes

- Add `createRng(seed)` to `math/rng.js`: a seeded generator with its own `random`, `choose` and `randomBinomial`, which draw the same numbers for the same seed. `getState()` returns four plain numbers to keep in the game state, and `setState(state)` or `createRng({ state })` carries on from them, for replays and rewinds.

## 5.4.4

### Patch Changes

- `ToStringResult` matches functions by their signature instead of the `Function` type.

## 5.4.3

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance

## 5.4.2

### Patch Changes

- Fix a stick's axis moving at full speed one way whichever way it was pushed, `bouncy` never bouncing on `land`, `flip` never turning at the bounds, and `renderTilemap` drawing every tile from the top-left of the sheet. `rotate` by no angle, and so `fromAngle(0)`, returns a new vector rather than `UNIT_VECTOR` itself, and `applyGravity` returns its position as a vector

## 5.4.1

### Patch Changes

- Storage defaults to the browser's `localStorage` only (`window.localStorage`), never Node's: during an SSX build or a server render, `withStorage`, the i18n locale, `createNativeStorage`'s browser fallback and the `readJSON`/`writeJSON` helpers keep nothing instead of sharing Node's process-wide store between requests, and Node 26 no longer warns that `--localstorage-file` was not provided.

## 5.4.0

### Minor Changes

- `pick` in `object`, `isPromiseLike` in `promise`, and `parseJSON`, `readItem` and `writeItem` in `storage`: reading and writing strings without throwing, with a storage, a function giving one, or one answering with promises. `readJSON` and `writeJSON` also take a function giving the storage.

  `@inglorious/utils/promise` (without `.js`) resolves: it pointed to files that don't exist.

## 5.3.0

### Minor Changes

- - `asSettled`, in the new `@inglorious/utils/promise.js`, yields the results of several promises in the order they settle. The first rejection is thrown, and the promises still pending never end up as unhandled rejections, even when several fail or the loop stops early.
  - `keepLast` in `@inglorious/utils/array.js` keeps the last items of an array, such as the most recent entries of a log. A count of zero keeps nothing, where a bare `slice(-0)` would keep everything.

## 5.2.0

### Minor Changes

- - `readJSON` and `writeJSON` move from `@inglorious/engine/storage.js` to `@inglorious/utils/storage.js`, so apps that are not games can save and load JSON from `localStorage` too. `@inglorious/engine/storage.js` is gone: import them from utils.
  - `writeJSON` answers `false` where there is no storage at all, rather than claiming a write that never happened, and `readJSON` answers the fallback where reading throws, such as storage blocked by the browser.

## 5.1.0

### Minor Changes

- `clone` copies plain data by hand rather than through a JSON round trip, which is several times faster across thousands of small objects, and copies more of what it is given.

  - Vectors stay vectors. The tag that marks an array as one is not enumerable, so the JSON round trip and `structuredClone` both drop it.
  - A `Date`, a `Map`, a `Set` and anything else that is not a plain object or an array goes through `structuredClone`, so it is copied as what it is rather than turned into a string or an empty object.
  - A key set to `undefined` is kept, where JSON dropped it.
  - Functions are kept by reference rather than dropped.
  - `produce` uses `clone`, so it gets the same speed and the same copies.

## 5.0.0

### Major Changes

- Make all utils modules singular. The plural paths are gone:

  - `@inglorious/utils/objects.js` → `@inglorious/utils/object.js` (and `data-structures/objects.js` → `data-structures/object.js`)
  - `@inglorious/utils/vectors.js` → `@inglorious/utils/vector.js` (and `math/vectors.js` → `math/vector.js`)
  - `@inglorious/utils/quaternions.js` → `@inglorious/utils/quaternion.js` (and `math/quaternions.js` → `math/quaternion.js`)
  - `math/numbers.js` → `math/number.js`
  - `functions/functions.js` → `functions/function.js`

  New shortcuts: `@inglorious/utils/array.js` and `@inglorious/utils/function.js`.

## 4.0.0

### Major Changes

- Provide shortcut paths to common utils functions

## 3.8.0

### Minor Changes

- Use PascalCase for type names

## 3.7.3

### Patch Changes

- Decrease bundles size

## 3.7.2

### Patch Changes

- Add TSX web todomvc example

## 3.7.1

### Patch Changes

- Exclude tests from NPM package

## 3.7.0

### Minor Changes

- Add object get and set, update clone

## 3.6.3

### Patch Changes

- Add directory info in every package.json

## 3.6.2

### Patch Changes

- Add eager mode by default on store

## 3.6.1

### Patch Changes

- Create react-store package

## 3.6.0

### Minor Changes

- Add infinite scroll and more vector operations

## 3.5.3

### Patch Changes

- Add an example of IngloriousScript with TypeScript

## 3.5.2

### Patch Changes

- 84025bf: Fix import without extension breaking server

## 3.5.1

### Patch Changes

- 9d76980: Refine type definitions
