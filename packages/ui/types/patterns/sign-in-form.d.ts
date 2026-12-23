import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

/** An action of the step besides sending it, such as resending a code. */
export interface SignInFormAction {
  label: Renderable
  isDisabled?: boolean
  onClick: () => void
}

export interface SignInFormProps {
  /** The form's id, which prefixes the title's. Defaults to `"iw-sign-in-form"`. */
  id?: string
  type?: string
  /** Names the step, such as "Welcome back". */
  title?: Renderable
  /** Defaults to `"h1"`. */
  titleElement?: "h1" | "h2"
  /** Shown under the title, such as the email the step is for. */
  message?: Renderable
  /** Goes back, such as to change the email. Without it, there is no button. */
  onBack?: () => void
  /** Defaults to `"Change"`. */
  backLabel?: Renderable
  /** The fields. */
  children?: Renderable
  error?: Renderable
  /** Defaults to `"Continue"`. */
  submitLabel?: Renderable
  /** Shown on the submit button while `isBusy`. */
  busyLabel?: Renderable
  /** Disables the buttons, such as while the step is on its way. */
  isBusy?: boolean
  actions?: SignInFormAction[]
  /** Lets the browser check the fields before sending. Defaults to `true`. */
  hasNativeValidation?: boolean
  className?: string
  /** Receives the form's data. */
  onSubmit?: (data: FormData) => void
  [key: string]: unknown
}

export type SignInFormType = {
  render(props: SignInFormProps): TemplateResult
  renderSignInForm(props: SignInFormProps): TemplateResult
  renderTitle(props: SignInFormProps): TemplateResult | null
  renderMessage(props: SignInFormProps): TemplateResult | null
  renderError(props: SignInFormProps): TemplateResult | null
  renderActions(props: SignInFormProps): TemplateResult
  renderAction(props: SignInFormProps, action: SignInFormAction): TemplateResult
}

export declare const SignInForm: SignInFormType
