import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

export interface StatProps {
  type?: string
  /** The figure, such as `12`. */
  value?: Renderable
  /** What it counts, such as "Orders". */
  label?: Renderable
  className?: string
  /** Makes it a button, such as one that opens what it counts. */
  onClick?: (event: MouseEvent) => void
  [key: string]: unknown
}

export type StatType = {
  render(props: StatProps): TemplateResult
}

export declare const Stat: StatType
