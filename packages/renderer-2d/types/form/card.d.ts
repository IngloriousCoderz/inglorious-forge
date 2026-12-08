import type { Entity } from "@inglorious/engine"

/** Where a card's buttons stack instead of its bottom: centred on `x`, `y`, `width` wide. */
export interface CardColumn {
  x: number
  y: number
  width: number
}

export interface CardEntity extends Omit<Entity, "size"> {
  /** Defaults to 520 by 240; depth counts as height. */
  size?: readonly number[]
  /** How many buttons it has, for `cardLayout`. Defaults to 1. */
  buttons?: number
  /** Stacks the buttons as wide as the inside, as a menu does. */
  stack?: boolean
  column?: CardColumn
  /** Each button side by side. Defaults to 220 by 38. */
  buttonSize?: readonly [number, number]
  /** From the panel's edge to its contents. Defaults to 28. */
  padding?: number
  /** Between buttons. Defaults to 12. */
  gap?: number
  /** The outline's and the title's colour. Defaults to `"black"`. */
  color?: string
  /** Defaults to `"white"`. */
  backgroundColor?: string
  /** Defaults to 1.5. */
  thickness?: number
  title?: string
  text?: string
  /** Defaults to 24. */
  titleSize?: number
  /** Defaults to 15. */
  textSize?: number
  textColor?: string
  /** The font family. Defaults to `"sans-serif"`. */
  font?: string
}

export interface CardBox {
  x: number
  y: number
  width: number
  height: number
}

/** The panel's box and each button's, from the card's position, y down. */
export function cardLayout(card: CardEntity): {
  left: number
  top: number
  width: number
  height: number
  buttons: CardBox[]
}

/** The card's buttons as entities placed on it, one layer up, with hitbox and touch collisions. */
export function cardButtons<B extends { id: string }>(
  card: CardEntity & { position: readonly number[]; layer?: number },
  buttons: readonly B[],
  type?: string,
): (B & Entity)[]

/** The collisions of a veil over a scene of `[width, depth]`. */
export function veilOver(size: readonly number[]): {
  hitbox: { shape: "rectangle"; size: number[] }
  touch: { shape: "rectangle"; size: number[] }
}

/** A panel filled and outlined, its title in bold at the top and its text wrapped below. */
export function renderCard(
  entity: CardEntity,
  ctx: CanvasRenderingContext2D,
): void
