import type { TemplateResult } from "@inglorious/web"

import type { SnackbarProps } from "../feedback/snackbar"
import type { Renderable } from "../shared/renderable"

export interface PromptBarProps {
  type?: string
  /** Defaults to `true`. */
  isOpen?: boolean
  /** The question, such as "Turn on notifications?". */
  message?: TemplateResult | string | number
  /** Defaults to `"Allow"`. */
  askLabel?: Renderable
  /** Defaults to `"Not now"`. */
  declineLabel?: Renderable
  /** Defaults to `"bottom-center"`. */
  position?: SnackbarProps["position"]
  className?: string
  onAsk?: () => void
  onDecline?: () => void
  [key: string]: unknown
}

export type PromptBarType = {
  render(props: PromptBarProps): TemplateResult | null
  renderActions(props: PromptBarProps): TemplateResult
}

export declare const PromptBar: PromptBarType
