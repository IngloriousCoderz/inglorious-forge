# Inglorious Renderer 2D

Renders entities to a Canvas2D context. Renderer-agnostic on the engine's side: the
engine never imports from here, it only knows that a type has a `render`.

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

## Drawing crowds

A game type's `render` draws one entity. A crowd kept in one entity (a pool, a world of
cells) is drawn by one `render` that loops over it, and three helpers keep that loop
cheap. They take canvas coordinates, so flip `y` as every renderer does (`-y`).

```js
import { circle, drawBatched } from "@inglorious/renderer-2d/batch.js"
import { additively, drawGlow } from "@inglorious/renderer-2d/glow.js"
import { prerender } from "@inglorious/renderer-2d/layer.js"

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

## TypeScript

Every renderer is typed with the entity it draws, such as `CircleEntity`, `RectangleEntity`, `TextEntity`, `ImageEntity`, `SpriteEntity` or `TilemapEntity`, each next to its renderer. Extend one for an entity a type draws with it:

```ts
import type { GameType } from "@inglorious/engine"
import { renderText, type TextEntity } from "@inglorious/renderer-2d/text.js"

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
