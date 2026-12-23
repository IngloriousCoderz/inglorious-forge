/**
 * @typedef {import('../../../types/patterns/sign-in-options').SignInOptionsProps} SignInOptionsProps
 * @typedef {import('../../../types/patterns/sign-in-options').SignInProvider} SignInProvider
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"
import { Icon } from "../../data-display/icon/index.js"

export const SignInOptions = {
  /**
   * Renders the ways to sign in besides a form: a button for each provider,
   * such as Google or GitHub, and one for a passkey, under an "or" divider.
   * Choosing one calls `onProvider` or `onPasskey`: signing in is the app's,
   * so it fits any backend. Renders nothing without any.
   * @param {SignInOptionsProps} props
   * @returns {TemplateResult | typeof nothing}
   */
  render(props) {
    const { providers = [], onPasskey } = props
    if (!providers.length && !onPasskey) return nothing
    return this.renderSignInOptions(props)
  },

  /**
   * Renders the group and composes its pieces.
   * @param {SignInOptionsProps} props
   * @returns {TemplateResult}
   */
  renderSignInOptions(props) {
    const { providers = [], children, className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<div
      class=${classMap({ "iw-sign-in-options": true, ...extraClasses })}
    >
      ${this.renderDivider(props)}
      ${providers.map((provider) => this.renderProvider(props, provider))}
      ${this.renderPasskey(props)}
      ${when(
        children,
        () => html`<div class="iw-sign-in-options-footer">${children}</div>`,
      )}
    </div>`
  },

  /**
   * Renders the divider, with `dividerLabel` in its middle, unless
   * `hasDivider` is false.
   * @param {SignInOptionsProps} props
   * @returns {TemplateResult | null}
   */
  renderDivider({ hasDivider = true, dividerLabel = "or" }) {
    return when(
      hasDivider,
      () =>
        html`<p class="iw-sign-in-options-divider">
          <span>${dividerLabel}</span>
        </p>`,
    )
  },

  /**
   * Renders a provider's button, with its logo.
   * @param {SignInOptionsProps} props
   * @param {SignInProvider} provider
   * @returns {TemplateResult}
   */
  renderProvider({ isDisabled = false, onProvider }, provider) {
    const label = provider.icon
      ? html`${Icon.render({ icon: provider.icon })} ${provider.label}`
      : provider.label
    return Button.render({
      children: label,
      variant: provider.variant ?? "outline",
      color: provider.color ?? "default",
      isFullWidth: true,
      isDisabled,
      onClick: () => onProvider?.(provider.id),
    })
  },

  /**
   * Renders the passkey's button, if there is `onPasskey`.
   * @param {SignInOptionsProps} props
   * @returns {TemplateResult | null}
   */
  renderPasskey({
    passkeyLabel = "Sign in with a passkey",
    isDisabled = false,
    onPasskey,
  }) {
    return when(onPasskey, () =>
      Button.render({
        children: passkeyLabel,
        variant: "ghost",
        color: "primary",
        isFullWidth: true,
        isDisabled,
        onClick: onPasskey,
      }),
    )
  },
}
