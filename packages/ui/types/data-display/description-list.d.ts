import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

/** A label and its value. */
export interface DescriptionListItem {
  label: Renderable
  /** Shows `emptyValue` while empty. */
  value?: Renderable
  /** Makes the value a link. */
  href?: string
  /** Opens the link in a new tab. */
  isExternal?: boolean
}

export interface DescriptionListProps {
  type?: string
  items?: DescriptionListItem[]
  /** Shown for an empty value. Defaults to `"—"`. */
  emptyValue?: Renderable
  /** Shows long values in full, over more lines, instead of cutting them to one. */
  isWrapping?: boolean
  className?: string
  [key: string]: unknown
}

export type DescriptionListType = {
  render(props: DescriptionListProps): TemplateResult
  renderItem(
    props: DescriptionListProps,
    item: DescriptionListItem,
  ): TemplateResult
}

export declare const DescriptionList: DescriptionListType
