import type { TemplateResult } from "@inglorious/web"

export interface SwitchProps {
  id?: string
  name?: string
  label?: string | TemplateResult
  /** A line of detail under the label. */
  description?: string | TemplateResult
  isChecked?: boolean
  isDisabled?: boolean
  color?: "primary" | "secondary" | "success" | "warning" | "error" | "info"
  size?: "sm" | "md" | "lg"
  /** Where the label sits: after the track (default) or before it. */
  labelPlacement?: "start" | "end"
  /** Spreads the label and the track to the row's ends. */
  isFullWidth?: boolean
  onChange?: (value: boolean) => void
  [key: string]: unknown
}

export type SwitchType = {
  render(props: SwitchProps): TemplateResult
}

export declare const Switch: SwitchType
