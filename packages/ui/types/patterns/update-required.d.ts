import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

export interface UpdateRequiredProps {
  /** Prefixes the title's id. Defaults to `"iw-update-required"`. */
  id?: string
  type?: string
  /** Shown above the title, such as the app's logo. */
  logo?: Renderable
  /** Defaults to `"Time to update"`. */
  title?: Renderable
  /** Defaults to `"h1"`. */
  titleElement?: "h1" | "h2"
  /** Why, such as where to update it from. */
  message?: Renderable
  /** Defaults to `"Update"`. */
  updateLabel?: Renderable
  className?: string
  /** Updates the app, such as by opening its store page. Without it, there is no button. */
  onUpdate?: () => void
  [key: string]: unknown
}

export type UpdateRequiredType = {
  render(props: UpdateRequiredProps): TemplateResult
  renderUpdateRequired(props: UpdateRequiredProps): TemplateResult
  renderTitle(props: UpdateRequiredProps): TemplateResult
  renderUpdate(props: UpdateRequiredProps): TemplateResult | symbol
}

export declare const UpdateRequired: UpdateRequiredType
