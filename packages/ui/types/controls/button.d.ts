import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

export interface ButtonProps {
  id?: string
  type?: string
  children?: Renderable
  variant?: "default" | "outline" | "ghost"
  color?:
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "error"
    | "info"
    | "contrast"
  size?: "xs" | "sm" | "md" | "lg"
  shape?: "rectangle" | "pill" | "round" | "square"
  isDisabled?: boolean
  isPressed?: boolean
  isFullWidth?: boolean
  buttonType?: "button" | "submit" | "reset" | "menu"
  /** Renders a link styled as a button instead of a `<button>` */
  href?: string
  ariaLabel?: string
  isAriaPressed?: boolean
  className?: string
  /** File types the picker offers, as in the native `accept` attribute */
  accept?: string
  /** Lets the picker select more than one file */
  isMultiple?: boolean
  onClick?: (event: MouseEvent) => void
  /** Turns the button into a file picker; called with the chosen files */
  onFileSelect?: (files: FileList) => void
  [key: string]: unknown
}

export type ButtonType = {
  render(props: ButtonProps): TemplateResult
}

export declare const Button: ButtonType
