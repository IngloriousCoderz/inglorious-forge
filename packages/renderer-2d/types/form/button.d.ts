import type { Entity } from "@inglorious/engine"

export interface ButtonEntity extends Omit<Entity, "size"> {
  /** Defaults to 100 by 50; depth counts as height. */
  size?: readonly number[]
  /** The outline's, the tint's and the label's colour. Defaults to `"black"`. */
  color?: string
  /** Painted under the tint, when given. */
  backgroundColor?: string
  /** Defaults to 1.5. */
  thickness?: number
  label?: string
  labelColor?: string
  /** Defaults to 14. */
  labelSize?: number
  /** The label's font family. Defaults to `"sans-serif"`. */
  font?: string
  /** Lit up while the pointer is over it; `button()` keeps it. */
  hovered?: boolean
  /** Lit up most while `"pressed"`. */
  state?: string
}

/** A box outlined in its colour and tinted with it, more when hovered, most when pressed. */
export function renderButton(
  entity: ButtonEntity,
  ctx: CanvasRenderingContext2D,
): void
