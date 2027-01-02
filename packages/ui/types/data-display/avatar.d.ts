import type { TemplateResult } from "@inglorious/web"

export interface AvatarProps {
  id?: string
  src?: string
  /** The person's name: gives the initials and, without `alt`, names the avatar. */
  name?: string | null
  /** Names the picture, or the initials when there is none; `""` hides it from assistive tech. */
  alt?: string
  /** Defaults to the first letters of the first and last words of `name`. */
  initials?: string
  size?: "sm" | "md" | "lg" | "xl" | "2xl"
  shape?: "circle" | "square"
  color?:
    | "default"
    | "auto"
    | "primary"
    | "secondary"
    | "success"
    | "warning"
    | "error"
    | "info"
  backgroundColor?: string
  textColor?: string
  children?: TemplateResult | string | number
  onClick?: (event: MouseEvent) => void
  /** Removes the picture, from an × in its corner. Without `src` there is no ×. */
  onRemove?: (event: MouseEvent) => void
  /** Names the ×. Defaults to `"Remove"`. */
  removeLabel?: string
  isRemoveDisabled?: boolean
  [key: string]: unknown
}

export type AvatarType = {
  render(props: AvatarProps): TemplateResult
}

export declare const Avatar: AvatarType
