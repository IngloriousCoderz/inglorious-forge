# Inglorious Renderer 2D

Renders entities to a Canvas2D context. Renderer-agnostic on the engine's side: the
engine never imports from here, it only knows that a type has a `render`.

Modules are grouped by family, and each import path names its folder:
`@inglorious/renderer-2d/shapes/text.js`. `image/` draws pictures (images, sprites,
tilemaps, pixel art), `shapes/` primitives (circle, rectangle, text), `crowds/` helpers
for drawing many things in one `render` (batches, glows, prerendered layers, particles),
`debug/` dev overlays and stand-ins (camera frame, placeholder character, FPS, cursor),
`form/` canvas controls, and `system/` the machinery `createRenderer` wires together.
Standalone features sit at the root: `film.js` and `text-grid.js`.

## Images

### `renderImage(entity, ctx, api)`

Draws the entity's image. A frame is said in the sheet's own units, so there is one place
to say it rather than two that have to be kept in step:

| on `entity.image`                                                            | on the entity                                  |
| ---------------------------------------------------------------------------- | ---------------------------------------------- |
| `id`, `src`, `x`, `y` — where in the sheet the frame starts, **in pixels**   | `anchor`, `flipX`, `flipY`, `opacity`, `scale` |
| `imageSize` — how big the whole sheet is                                     |                                                |
| `tileSize` — how big one cell of its grid is; the default is the whole sheet |                                                |
| `frameSize` — how much of it this frame reads; the default is a whole cell   |                                                |

A frame wider than a cell, or sitting inside one with background around it, says so with
`frameSize`. `imageSize` is left alone by anything that crops, because it is what tells a
sheet into how many cells it cuts — so it must keep meaning the whole sheet.

```js
const types = {
  Brick: [
    {
      render: renderImage,
      create(entity) {
        // Anywhere else in the game would be the wrong place for this, but the sheet is
        // described once and every brick is pointed at one frame of it.
        entity.image = {
          id: "breakout",
          imageSize: [192, 256],
          tileSize: [32, 16],
          x: 96,
          y: 48,
          frameSize: [32, 16],
        }
      },
    },
  ],
}
```

## Anchors

Sprites and shapes can be anchored by any of nine points, named in
`@inglorious/engine/physics/anchor.js` rather than written as pairs of numbers:

```js
import { BOTTOM_LEFT, TOP_LEFT } from "@inglorious/engine/physics/anchor.js"

// Drawn from its top left corner, which is where a sprite sheet's own coordinates point.
{ type: "Ball", position: v(212, 40, 0), size: v(8, 8, 0), anchor: TOP_LEFT }

// Sitting on the position, which is what a floor is.
{ type: "Platform", position: v(0, 0, 0), size: v(64, 16, 0), anchor: BOTTOM_LEFT }
```

`TOP_LEFT`, `TOP_CENTER`, `TOP_RIGHT`, `LEFT`, `CENTER`, `RIGHT`, `BOTTOM_LEFT`,
`BOTTOM_CENTER`, `BOTTOM_RIGHT`. Anchors count from the top on both vertical axes, so
`BOTTOM_LEFT` is on the floor. `CENTER` is the default.

## Shapes

`renderRectangle`, `renderCircle`, `renderLine`, `renderText` and friends. Each takes its
geometry from the entity (`position`, `size`, `rotation`, `color`, `opacity`) so that a
shape and the sprite standing in for it cannot drift apart.

A number that changes (a score, a timer, a counter) should keep its width, or the text
around it shakes as it counts. CSS says so with `font-variant-numeric: tabular-nums`, which
a canvas lacks: give a text entity `tabular: true`, or draw a line yourself with
`fillTabular(ctx, text, x, y)` (and measure it with `measureTabular`) from
`shapes/text.js`. Each digit is centred in a cell as wide as the font's widest, in any
font, so there is no need for a monospace one.

## Drawing crowds

A game type's `render` draws one entity. A crowd kept in one entity (a pool, a world of
cells) is drawn by one `render` that loops over it, and three helpers keep that loop
cheap. They take canvas coordinates, so flip `y` as every renderer does (`-y`).

```js
import { circle, drawBatched } from "@inglorious/renderer-2d/crowds/batch.js"
import { additively, drawGlow } from "@inglorious/renderer-2d/crowds/glow.js"
import { prerender } from "@inglorious/renderer-2d/crowds/layer.js"

let background // kept in the closure: an entity would be copied by the store

const HEALTHY = { fill: "#0d2f33", stroke: "#5eead4", lineWidth: 1.6 }
const WOUNDED = { ...HEALTHY, alpha: 0.5 }

function renderColony({ cells }, ctx) {
  // Painted once, copied every frame.
  background ??= prerender(800, 600, (layer) => {
    layer.fillStyle = "#03080d"
    layer.fillRect(0, 0, 800, 600)
  })
  ctx.drawImage(background, 0, -600)

  // A cached halo per colour and size, adding light where cells crowd.
  additively(ctx, () => {
    for (const cell of cells) drawGlow(ctx, cell.x, -cell.y, 20, "#5eead4", 0.5)
  })

  // One path per style, not one per cell.
  drawBatched(
    ctx,
    cells,
    (cell) => (cell.health > 0.5 ? HEALTHY : WOUNDED),
    (ctx, cell) => circle(ctx, cell.x, -cell.y, cell.radius),
  )
}
```

- `prerender(width, height, paint)` paints a surface once (`OffscreenCanvas`, or a
  `<canvas>` without one) and returns it for `drawImage`. `createSurface` is the blank
  surface alone.
- `drawGlow(ctx, x, y, radius, color, opacity)` draws a soft halo from a sprite made once
  per colour and whole-pixel radius, kept per context (`glowSprite` returns it). Any CSS
  colour works. `additively(ctx, draw)` runs `draw` with `"lighter"` compositing.
- `drawBatched(ctx, items, styleOf, trace)` groups members by the style object
  `styleOf` returns (by identity: return shared constants; `null` skips one), traces each
  group into one path and fills and strokes it once. `items` can be a count, for pools:
  members are then indexes. A style has `fill`, `stroke`, `lineWidth`, `alpha`, `dash`,
  `composite`. Members of one style cannot stack in a chosen order: draw layers (halo,
  body, nucleus) as separate batches. `circle(ctx, x, y, r)` adds a circle as its own
  subpath, so circles in one path are not joined by lines.

## Pixel art

Small sprites can be written in the code as text: one string per row, one character per
pixel, and a palette from characters to CSS colours. `.` and spaces are transparent, as is
a character the palette maps to `null`; a character the palette lacks throws, so a typo
shows. The art is painted once and drawn as an image from then on.

```js
import { pixelSheet } from "@inglorious/renderer-2d/image/pixels.js"
import { renderSprite } from "@inglorious/renderer-2d/image/sprite.js"
import { v } from "@inglorious/utils/v.js"

const PALETTE = { A: "#ffb02e", P: "#ece8df", D: "#0f0f0d" }
const IDLE = ["..AAAA..", ".APPPPA.", ".APDPDA.", "..AAAA.."]
const BLINK = ["..AAAA..", ".APPPPA.", ".APPPPA.", "..AAAA.."]

// Frame i is tile i, every tile 8x4 art pixels, painted 4 canvas pixels each.
const bit = pixelSheet([IDLE, BLINK], PALETTE, 4)

const types = {
  Bit: [
    {
      render: renderSprite,
      create(entity, event, api) {
        api.getType("Images").set("bit", bit.surface)
      },
    },
  ],
}

const entities = {
  bit: {
    type: "Bit",
    position: v(100, 0, 100),
    sprite: {
      image: { id: "bit", imageSize: bit.imageSize, tileSize: bit.tileSize },
      frames: { idle: [0, 0, 0, 1] },
      state: "idle",
      value: 0,
      speed: 0.2,
    },
  },
}
```

- `pixelSheet(frames, palette, scale)` lays the frames side by side, each tile as large as
  the largest frame; a smaller frame stands on the tile's bottom edge, centred, so a frame
  one row shorter bobs down. It returns `{ surface, imageSize, tileSize }`: the surface
  goes to the `Images` with `set(id, surface)`, the sizes go in the sprite, and
  `renderSprite`, `Sprite.play` and the flip flags work as for any sheet.
- `pixelSprite(rows, palette, scale)` paints one picture on a surface of its own, for
  `ctx.drawImage(sprite, x, y)` each frame.
- `paintPixels(ctx, rows, palette, x, y, scale)` paints into a context, such as a
  `prerender`ed background.
- Paint at the size you draw (`scale`, a whole number), or set `pixelated` on the game:
  scaled up with smoothing on, pixel art blurs.
- Keep surfaces out of entities: the store copies entities and cannot copy a canvas.
- Swap colours by baking another palette (`{ ...PALETTE, A: "#5eead4" }`), and build
  frames from parts with array spreads (`[...head, ...body, ...legs.stepA]`).

For pixel art in a web page rather than a canvas, `@inglorious/web/rendering/pixel-sprite` writes
the same rows as SVG.

## ASCII screens

A screen of coloured characters, as terminals and roguelikes show: compose a text grid
from `@inglorious/utils/data-structures/text-grid.js` (`putChar`, `putText`, `fillCells`,
`putBox`, `bar`), then draw it from a `render`.

```js
import { drawTextGrid } from "@inglorious/renderer-2d/text-grid.js"
import {
  bar,
  clearTextGrid,
  createTextGrid,
  putBox,
  putText,
} from "@inglorious/utils/data-structures/text-grid.js"
import { v } from "@inglorious/utils/v.js"

// 80 cells of 10x20 pixels fill an 800x600 game, as a terminal would.
const LAYOUT = { cellWidth: 10, cellHeight: 20 }
const FRAME = { color: "#39ff88", border: "double" }
const HEALTH = { color: "#ff4d6d" }

// How the screen looks is not game state: keep the grid outside the store.
const grid = createTextGrid(80, 30, "#6f7f77")

const types = {
  Screen: [
    {
      render(entity, ctx, api) {
        const { hp, maxHp } = api.getEntity("player")
        clearTextGrid(grid)
        putBox(grid, 0, 0, 80, 30, FRAME)
        putText(grid, 2, 1, `HP [${bar(10, hp / maxHp)}]`, HEALTH)
        drawTextGrid(ctx, grid, LAYOUT)
      },
    },
  ],
}

const entities = { screen: { type: "Screen", position: v(0, 0, 0) } }
```

- `drawTextGrid(ctx, grid, { cellWidth, cellHeight, font, x, y })` draws the grid with its
  bottom left corner on the entity's position and row 0 at the top. Backgrounds go first,
  merged into one rectangle per run of a colour on a row, then each character centred in
  its cell; the fill colour is set only when it changes.
- Without `font`, a monospace font is measured and sized so a character is exactly a cell
  wide (no taller than the cell): box-drawing lines meet across columns, and with cells
  twice as high as wide, across rows too.
- `x` and `y` move the grid by canvas pixels, rounded to whole ones (a fractional offset
  shows faint lines between rows of one background): pass a random offset for a screen
  shake.
- `putParticles(grid, entity, layout, glyphs)` writes a particles entity
  (`@inglorious/engine/behaviors/particles.js`) into the grid, each particle a character
  in its burst's colour, stepping through `glyphs` (default `"#*+·"`) as it ages. The
  particles move in world pixels, with the grid standing on the world's origin.

## Film

For story-driven games, the film grammar of `@inglorious/engine/behaviors/film.js`: one
still picture per shot, each slowly pushing in (6% over 12 s), cuts that dip through black
(0.6 s), and title cards. The state is in entities, changed by the game's events; these
renderers draw it.

```js
import {
  createFilm,
  createTitleCard,
  cut,
  film,
  showTitleCard,
  titleCard,
} from "@inglorious/engine/behaviors/film.js"
import { renderFilm, renderTitleCard } from "@inglorious/renderer-2d/film.js"
import { v } from "@inglorious/utils/v.js"

const types = {
  Film: [
    { render: renderFilm },
    film(),
    {
      lifeStart(entity) {
        cut(entity, "bedroom")
      },
      personDie(entity) {
        cut(entity, null)
      },
    },
  ],
  TitleCard: [
    { render: renderTitleCard },
    titleCard(),
    {
      lifeStart(entity, life) {
        showTitleCard(entity, `Life #${life.number}`, `Age ${life.age}`)
      },
    },
  ],
}

const entities = {
  film: createFilm({ layer: -20 }),
  titleCard: createTitleCard({ position: v(640, 480, 0), size: 52, layer: 10 }),
}
```

- A shot is an image id among the `Images` (load the stills there), or `null` for black.
  Cutting to the shot already showing does nothing.
- `renderFilm` fills a frame with its bottom left corner on the entity's position, `size`
  wide and high (the whole game by default), covering it as CSS `object-fit: cover` does
  and clipped to it. `focus`, as fractions of the frame from its bottom left (`[0.5, 0.2]`
  is low in the middle), is the point that stays put, both in the crop and in the push-in:
  focus a backdrop on its floor and the floor stays under the characters' feet.
- Pass `cutSeconds`, `pushIn` and `pushSeconds` to `createFilm` to change the timing.
- What stands in front of the shot fades with it: multiply its opacity by
  `1 - filmBlack(api.getEntity("film"))`.
- `renderTitleCard` centres the title on the entity's position, the subtitle under it, over
  a translucent band across the game. `size` is the title's font size, then `font`,
  `weight`, `color` and `shade` (`null` for no band). For a card with more to it, write
  its render and read `titleCardOpacity(entity)`.
- `drawShot(ctx, image, width, height, zoom, focus)` draws one picture that way, for a
  shot drawn by a render of your own.

## TypeScript

Every renderer is typed with the entity it draws, such as `CircleEntity`, `RectangleEntity`, `TextEntity`, `ImageEntity`, `SpriteEntity` or `TilemapEntity`, each next to its renderer. Extend one for an entity a type draws with it:

```ts
import type { GameType } from "@inglorious/engine"
import {
  renderText,
  type TextEntity,
} from "@inglorious/renderer-2d/shapes/text.js"

interface ScoreEntity extends TextEntity {
  points: number
}

const Score: GameType<ScoreEntity> = {
  render: renderText,
  coinCollect(entity) {
    entity.points++
  },
}
```
