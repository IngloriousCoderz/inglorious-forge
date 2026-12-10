import { v } from "@inglorious/utils/v.js"

import { zoomOn } from "../types/zoom"

declare const ctx: CanvasRenderingContext2D

zoomOn(ctx, [800, 600], v(100, 0, 50), 3, 0.5)
zoomOn(ctx, [800, 600], [100, 0, 50], 3, 1)
