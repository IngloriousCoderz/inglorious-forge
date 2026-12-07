import type { Entity, Handler } from "@inglorious/engine"

export interface TextParams {
  /** Lines are split on `\n`. */
  value?: string
  /** Pixels. Defaults to 16. */
  size?: number
  /** Defaults to `"sans-serif"`. */
  font?: string
  /** Defaults to `"black"`. */
  color?: string
  textAlign?: CanvasTextAlign
  /** Defaults to `"top"`. */
  baseline?: CanvasTextBaseline
}

export interface TextEntity
  extends Omit<Entity, "size">, Omit<TextParams, "size"> {
  size?: number
  /** Pixels between lines. Defaults to the size. */
  lineHeight?: number
  /** Such as `"bold"`. */
  weight?: string
  /** Lines longer than this wrap at spaces, or shrink with `fit`. */
  maxWidth?: number
  /** With `maxWidth`, shrink the text until its longest line fits instead of wrapping. */
  fit?: boolean
  /** The smallest `fit` shrinks to. Defaults to 1. */
  minSize?: number
  /** Digits in cells of equal width, so a changing number keeps its width (`fillTabular`). */
  tabular?: boolean
}

export function renderText(
  entity: TextEntity,
  ctx: CanvasRenderingContext2D,
): void

/** Splits a text into lines no wider than `maxWidth` in the context's current font. */
export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[]

/**
 * Draws `text` with tabular figures: each digit centred in a cell as wide as the font's
 * widest digit, as CSS `font-variant-numeric: tabular-nums` does. Follows `textAlign`.
 * Returns how wide it was drawn.
 */
export function fillTabular(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
): number

/** How wide `fillTabular` draws `text` in the context's current font. */
export function measureTabular(
  ctx: CanvasRenderingContext2D,
  text: string,
): number

/** A type that draws text, starting from `params`. */
export function text(params?: TextParams): {
  render: typeof renderText
  create: Handler<TextEntity>
}
