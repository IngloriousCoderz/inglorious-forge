import { fillTabular, measureTabular, renderText } from "../types/shapes/text"

declare const ctx: CanvasRenderingContext2D

const width: number = fillTabular(ctx, "Score: 120", 10, 20)
const measured: number = measureTabular(ctx, "Score: 120")
renderText({ type: "Score", value: "120", tabular: true }, ctx)

// @ts-expect-error tabular is on or off
renderText({ type: "Score", value: "120", tabular: "yes" }, ctx)

void width
void measured
