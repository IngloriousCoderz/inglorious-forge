---
name: utils
description: "@inglorious/utils: vectors, math, objects, arrays, functions, storage, algorithms and physics helpers."
---

# @inglorious/utils

What belongs here: support functions any project could use, game, app, server or script, in the spirit of lodash or dayjs: mostly pure, on plain data, knowing nothing of entities, events, the store, ticks or the page's address. Something only a game needs goes in the engine (`@inglorious/engine/core/`, or a behavior), something only a web app needs in web; physics stays here, in `physics/`. Browser I/O that apps want too (storage, JSON files) is allowed, failing quietly where there is no browser.

Prefer subpath imports. Mostly pure; side effects: RNG, `debounce`/`throttle`, `merge`/`set`, storage, files. Each module is named after the singular thing it is about (`math/vector.js` holds `add` and `scale`; `clamp` exists in both `number.js` and `vector.js`).

```javascript
import { v, ensureV } from "@inglorious/utils/v.js";
import { pipe, compose, isFunction } from "@inglorious/utils/function.js";
import { get, set, clone, produce, serialize, deserialize, fingerprint } from "@inglorious/utils/object.js";
import { extend, merge, defaults } from "@inglorious/utils/data-structures/object.js";
import { ensureArray, contains, remove } from "@inglorious/utils/data-structures/array.js";
import { createBoard, toString } from "@inglorious/utils/data-structures/board.js";
import { createGrid, createField, sample, cellsInCircle } from "@inglorious/utils/data-structures/field.js";
import { createPool, addTo, removeFrom } from "@inglorious/utils/data-structures/pool.js";
import { createSpatialIndex, indexPoints, countNear, findNear, forEachNear } from "@inglorious/utils/data-structures/spatial-index.js";
import { scratch } from "@inglorious/utils/data-structures/scratch.js";
import { pixelRuns } from "@inglorious/utils/data-structures/pixels.js";
import { magnitude, sum, subtract, clamp, ZERO_VECTOR, UNIT_VECTOR } from "@inglorious/utils/math/vector.js";
import { mod, snap } from "@inglorious/utils/math/number.js";
import { easeOutCubic, easeInOutSine, smoothstep, flip, inOut } from "@inglorious/utils/math/easing.js"; // easings.net's curves: easeIn|easeOut|easeInOut × Sine|Quad|Cubic|Quart|Quint|Expo|Circ|Back|Elastic|Bounce, plus linear, smoothstep, smootherstep
import { lerp } from "@inglorious/utils/math/linear-interpolation.js"; // lerp(a, b, smoothstep(t)) eases between a and b
import { random, createRng } from "@inglorious/utils/math/rng.js";
import { toRange, toRadians, toDegrees } from "@inglorious/utils/math/trigonometry.js";
import { decide } from "@inglorious/utils/algorithms/decision-tree.js";
import { findPath } from "@inglorious/utils/algorithms/path-finding.js";
import { chooseByUtility } from "@inglorious/utils/algorithms/utility.js"; // chooseByUtility({ wander: 0.25, flee: enemy ? 0.8 : 0 }) → "flee": the best-scored key, a ready fsm state
import { applyVelocity } from "@inglorious/utils/physics/velocity.js";
import { applyFriction } from "@inglorious/utils/physics/friction.js";
import { applyGravity } from "@inglorious/utils/physics/gravity.js";
import { applySpring } from "@inglorious/utils/physics/spring.js"; // applySpring({ position, velocity, acceleration, stiffness, damping }, dt) → { position, velocity }
import { stepCurrent, pushCurrent, divergence } from "@inglorious/utils/physics/fluid.js";
import { measureFlow, transport } from "@inglorious/utils/physics/transport.js";
import { separateDiscs } from "@inglorious/utils/physics/disc.js";
import { readJSON, writeJSON } from "@inglorious/utils/storage.js";
import { saveJSON, onDroppedJSON } from "@inglorious/utils/files.js";
```

Storage helpers never throw. `readItem`/`writeItem` handle raw strings, including storages answering with promises (Capacitor Preferences); `parseJSON(raw, fallback)`. Also `pick(obj, keys)` in object and `isPromiseLike` in promise.

Namespace form: `import { algorithms, dataStructures, functions, math, physics, v } from "@inglorious/utils"`.

- Vectors are arrays tagged by `v()` (non-enumerable `__isVector__`) and mutable: copy shared ones with `v(...ZERO_VECTOR)`, not a spread (drops the tag). Name components: `const [, NO_RISE, NO_DEPTH] = ZERO_VECTOR`.
- `sum`/`subtract` take any number of vectors.
- `get(obj, "a.b.0.c")`, `set` mutates, `produce(obj, draft => ...)`, `extend` immutable deep merge, `merge` mutable, `defaults`.
- `serialize`/`deserialize`: event wire format (multiplayer).
- `random()` float 0–1, `random(1, 6)` integer, `random(0.5, 1.5)` float. Uses `Math.random`.
- `createRng(seed)` has its own `random`/`choose`/`randomBinomial`, same draws for the same seed. Keep `getState()` (four numbers) in the game state; resume with `createRng({ state })` or `setState`.
- Board vs field: a board holds discrete things per cell; a field holds a number that varies smoothly over an area (`Float64Array`, row-major like a board), read anywhere with `sample(field, grid, x, z)` (bilinear). `createGrid(width, depth, columns)` makes square cells; `cellsInCircle` gives weighted cells for brushes and sources.
- Crowds (thousands of particles or agents) as a pool, one typed array per property: `createPool(capacity, { x: Float64Array, genome: { type: Uint8Array, stride: 24 }, host: { type: Int32Array, fill: -1 } })`, read as `pool.x[i]`. `addTo(pool)` returns the new index (-1 when full) with every slot at its `fill`; `removeFrom(pool, i)` moves the last thing into `i` and returns its old index, so references by index can follow. Indexes are not stable: keep an id property. A plain object, so `structuredClone` and the store copy it; keep the whole crowd in one entity rather than one entity per thing.
- `createSpatialIndex()` once, then `indexPoints(index, x, z, count, width, depth, bucketSize)` every tick (buffers reused); `countNear(index, x, z, radius, limit)` and `findNear(index, x, z, radius, accept)` (returns the point's place in `x`/`z`, or -1) and `forEachNear(index, x, z, radius, visit)` only look at the buckets the circle touches. Prefer it to a hand-rolled grid of linked lists.
- A current (water, air) over a field grid, after Stam's "Stable Fluids": `u`, `v` = two fields, speeds in world units per step. `pushCurrent(u, v, grid, { x, z, dx, dz, radius })` stirs it, `stepCurrent(u, v, grid, { damping, viscosity, maxSpeed, pressureIterations, backgroundU, backgroundV })` moves it on in place (swirls, fades, never through the edges, settles on the background fields or at rest; deterministic). Concentrations carried by it without loss: `const flow = measureFlow(u, v, grid)` once a step, then `transport(field, flow, diffusion)` for each field (heat, food, scent); `total(field)` changes only through what you add.
- Solid discs that never overlap (cells, coins, a crowd from above): `separateDiscs(pool, { radius, width, depth, largest, skip, moved })` once a step after moving; `radius` a number or `(i) => r` (then give `largest`), `skip(i)` for dead slots, `moved: { dx, dz }` adds up each push to move what goes with the disc. Position-based, no velocities; a dense crowd settles over a few steps.
- `escapeHTML(value)` (`data-structures/string.js`): text safe in an HTML attribute or element, for HTML written as strings outside lit-html.
- `scratch(name, length, Type = Float64Array)`: a typed array reused across calls for the same name, length and type; not state, fill it before reading it.
- `pixelRuns(rows, palette)`: pixel art as text (one string per row, one character per pixel; `.`, spaces and keys mapped to `null` transparent; a key missing from the palette throws) → `{ width, height, runs: [{ x, y, length, color }] }`. Drawn by `@inglorious/renderer-2d/image/pixels.js` (canvas) and `@inglorious/web/rendering/pixel-sprite` (SVG).
- `createTextGrid(columns, rows, color)` (`data-structures/text-grid.js`): a screen of coloured characters as plain data, row 0 at the top. `putChar(grid, col, row, char, { color, background })` (rounded, outside ignored; background kept unless given, `null` clears), `putText(..., { align: "left" | "center" | "right" })` (one code point per cell; `grid.columns / 2` centres), `fillCells`, `putBox(..., { border: "single" | "double" | "heavy" | "round" })`, `bar(width, fraction)` → `"███░░"`, `clearTextGrid`, `cellAt`, `textGridLines(grid)` to assert a screen in tests. Drawn by `@inglorious/renderer-2d/text-grid.js`.
- `split({ from, to }, maxLength)` in `math/segment.js` cuts a segment into equal pieces, to spread an effect along a drag or a beam.
- `decide({ test: (ctx) => "branch", branch: () => ... }, ctx)`.
- `findPath({ nodes: { a: [0, 0] }, arcs: [{ from, to, cost }] }, "a", "c")`.
- `readJSON(key, fallback, storage = localStorage)` never throws; `writeJSON` returns `false` if not written.
- `fingerprint(value)`: a short hash of plain data and typed arrays (numbers by their bits), equal for equal content: tells whether two states are the same without keeping either.
- `saveJSON(name, value)` downloads a value as a JSON file; `onDroppedJSON(onValue, { target, onError })` reads JSON files dropped on the window and returns the function that stops listening. Both do nothing without a browser.
