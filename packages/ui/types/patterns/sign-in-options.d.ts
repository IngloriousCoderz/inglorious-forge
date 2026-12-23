import type { TemplateResult } from "@inglorious/web"

import type { ButtonProps } from "../controls/button"
import type { IconData } from "../data-display/icon"
import type { Renderable } from "../shared/renderable"

/** A provider to sign in with, such as Google. */
export interface SignInProvider {
  /** What `onProvider` receives, such as `"google"`. */
  id: string
  /** Its button's words, such as "Continue with Google". */
  label: Renderable
  /** Its logo. */
  icon?: IconData
  /** Defaults to `"outline"`. */
  variant?: ButtonProps["variant"]
  /** Such as `"contrast"` for Apple's black or white button. */
  color?: ButtonProps["color"]
}

export interface SignInOptionsProps {
  type?: string
  providers?: SignInProvider[]
  /** Defaults to `"Sign in with a passkey"`. */
  passkeyLabel?: Renderable
  /** Shows the divider above the buttons. Defaults to `true`. */
  hasDivider?: boolean
  /** Defaults to `"or"`. */
  dividerLabel?: Renderable
  /** Disables the buttons, such as while signing in. */
  isDisabled?: boolean
  /** Shown under the buttons, such as the terms that signing in accepts. */
  children?: Renderable
  className?: string
  onProvider?: (id: string) => void
  /** Signs in with a passkey. Without it, there is no passkey button. */
  onPasskey?: () => void
  [key: string]: unknown
}

export type SignInOptionsType = {
  render(props: SignInOptionsProps): TemplateResult | symbol
  renderSignInOptions(props: SignInOptionsProps): TemplateResult
  renderDivider(props: SignInOptionsProps): TemplateResult | null
  renderProvider(
    props: SignInOptionsProps,
    provider: SignInProvider,
  ): TemplateResult
  renderPasskey(props: SignInOptionsProps): TemplateResult | null
}

export declare const SignInOptions: SignInOptionsType
