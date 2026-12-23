/**
 * @typedef {import('../../../types/patterns/sign-in-form').SignInFormProps} SignInFormProps
 * @typedef {import('../../../types/patterns/sign-in-form').SignInFormAction} SignInFormAction
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"
import { Alert } from "../../feedback/alert/index.js"

const DEFAULT_ID = "iw-sign-in-form"

export const SignInForm = {
  /**
   * Renders one step of signing in, signing up or resetting a password: a
   * title, a message with an optional way back, the fields, the error, the
   * submit button and the other actions. Sending it calls `onSubmit` with the
   * form's data: checking it with a backend is the app's.
   * @param {SignInFormProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderSignInForm(props)
  },

  /**
   * Renders the form and composes its pieces.
   * @param {SignInFormProps} props
   * @returns {TemplateResult}
   */
  renderSignInForm(props) {
    const {
      id = DEFAULT_ID,
      title,
      children,
      hasNativeValidation = true,
      className = "",
      onSubmit,
    } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<form
      id=${id}
      class=${classMap({ "iw-sign-in-form": true, ...extraClasses })}
      aria-labelledby=${title ? `${id}-title` : nothing}
      ?novalidate=${!hasNativeValidation}
      @submit=${(event) => {
        event.preventDefault()
        onSubmit?.(new FormData(event.currentTarget))
      }}
    >
      ${this.renderTitle(props)} ${this.renderMessage(props)}
      <div class="iw-sign-in-form-fields">${children}</div>
      ${this.renderError(props)} ${this.renderActions(props)}
    </form>`
  },

  /**
   * Renders the title, an `h1` unless `titleElement` is `"h2"`.
   * @param {SignInFormProps} props
   * @returns {TemplateResult | null}
   */
  renderTitle({ id = DEFAULT_ID, title, titleElement = "h1" }) {
    if (!title) return null
    return titleElement === "h2"
      ? html`<h2 id=${`${id}-title`} class="iw-sign-in-form-title">
          ${title}
        </h2>`
      : html`<h1 id=${`${id}-title`} class="iw-sign-in-form-title">
          ${title}
        </h1>`
  },

  /**
   * Renders the message, such as the email the step is for, followed by the
   * button that goes back, such as to change it.
   * @param {SignInFormProps} props
   * @returns {TemplateResult | null}
   */
  renderMessage({ message, backLabel = "Change", onBack }) {
    if (!message && !onBack) return null
    return html`<p class="iw-sign-in-form-message">
      ${message}
      ${when(onBack, () =>
        Button.render({
          children: backLabel,
          variant: "ghost",
          color: "primary",
          size: "sm",
          onClick: onBack,
        }),
      )}
    </p>`
  },

  /**
   * Renders the error, if there is one.
   * @param {SignInFormProps} props
   * @returns {TemplateResult | null}
   */
  renderError({ error }) {
    return when(error, () =>
      Alert.render({
        severity: "error",
        className: "iw-sign-in-form-error",
        children: error,
      }),
    )
  },

  /**
   * Renders the submit button, which shows `busyLabel` while `isBusy`, then
   * the other actions.
   * @param {SignInFormProps} props
   * @returns {TemplateResult}
   */
  renderActions(props) {
    const {
      submitLabel = "Continue",
      busyLabel,
      isBusy = false,
      actions = [],
    } = props
    return html`<div class="iw-sign-in-form-actions">
      ${Button.render({
        children: isBusy && busyLabel ? busyLabel : submitLabel,
        buttonType: "submit",
        color: "primary",
        isFullWidth: true,
        isDisabled: isBusy,
      })}
      ${actions.map((action) => this.renderAction(props, action))}
    </div>`
  },

  /**
   * Renders one of the other actions, such as resending a code.
   * @param {SignInFormProps} props
   * @param {SignInFormAction} action
   * @returns {TemplateResult}
   */
  renderAction({ isBusy = false }, action) {
    return Button.render({
      children: action.label,
      variant: "ghost",
      color: "primary",
      isFullWidth: true,
      isDisabled: isBusy || Boolean(action.isDisabled),
      onClick: action.onClick,
    })
  },
}
