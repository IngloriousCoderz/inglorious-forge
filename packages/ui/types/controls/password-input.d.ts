import type { TemplateResult } from "@inglorious/web"

import type { InputProps } from "./input"

/** An Input for a password, which can show it as text. */
export interface PasswordInputProps extends Omit<InputProps, "inputType"> {
  /** Shows the password as text. */
  isVisible?: boolean
  /** Names the show button for assistive tech. Defaults to `"Show password"`. */
  toggleLabel?: string
  /** Asks to show the password, or to hide it. Without it, there is no button. */
  onVisibilityToggle?: (isVisible: boolean) => void
}

export type PasswordInputType = {
  render(props: PasswordInputProps): TemplateResult
  renderToggle(props: PasswordInputProps): TemplateResult | symbol
}

export declare const PasswordInput: PasswordInputType
