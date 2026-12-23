import type { TemplateResult } from "@inglorious/web"

export interface FabProps {
  id?: string
  children?: TemplateResult | string | number
  color?:
    | "default"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "error"
    | "info"
    | "contrast"
  size?: "sm" | "md" | "lg"
  isDisabled?: boolean
  type?: "button" | "submit" | "reset" | "menu"
  isExtended?: boolean
  ariaLabel?: string
  onClick?: (event: MouseEvent) => void
  [key: string]: unknown
}

export type FabType = {
  render(props: FabProps): TemplateResult
}

export declare const Fab: FabType
