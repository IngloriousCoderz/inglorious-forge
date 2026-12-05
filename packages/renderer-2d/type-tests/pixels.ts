import type { GameApi } from "@inglorious/engine"
import type { images } from "@inglorious/engine/behaviors/images.js"
import type { PixelPalette } from "@inglorious/utils/data-structures/pixels.js"

import { paintPixels, pixelSheet, pixelSprite } from "../types/image/pixels"
import type { SpriteEntity } from "../types/image/sprite"

declare const ctx: CanvasRenderingContext2D
declare const api: GameApi

const PALETTE: PixelPalette = { A: "teal", B: "#e04f5f", h: null }
const IDLE = ["..AA..", ".ABBA.", "..AA.."]
const BLINK = ["..AA..", ".AAAA.", "..AA.."]

const heart = pixelSprite(IDLE, PALETTE, 4)
ctx.drawImage(heart, 10, 10)

paintPixels(ctx, IDLE, { ...PALETTE, B: null }, 0, 0, 2)

const bit = pixelSheet([IDLE, BLINK], PALETTE, 4)
// `getType` is typed for event handlers; the registry's own methods need its type.
const registry = api.getType("Images") as unknown as ReturnType<typeof images>
registry.set("bit", bit.surface)

export const entity: SpriteEntity = {
  id: "bit",
  type: "Bit",
  sprite: {
    image: { id: "bit", imageSize: bit.imageSize, tileSize: bit.tileSize },
    frames: { idle: [0, 0, 0, 1] },
    state: "idle",
    value: 0,
    speed: 0.2,
  },
}

// @ts-expect-error -- rows are strings
pixelSprite([[1, 2]], PALETTE)
