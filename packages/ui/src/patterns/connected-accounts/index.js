/**
 * @typedef {import('../../../types/patterns/connected-accounts').ConnectedAccountsProps} ConnectedAccountsProps
 * @typedef {import('../../../types/patterns/connected-accounts').ConnectedAccount} ConnectedAccount
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Switch } from "../../controls/switch/index.js"
import { Icon } from "../../data-display/icon/index.js"

const DEFAULT_ID = "iw-connected-accounts"

export const ConnectedAccounts = {
  /**
   * Renders the outside accounts a person can sign in with, such as Google or
   * GitHub, each with a switch that is on while it is connected. Turning one
   * on calls `onConnect`, off `onDisconnect`: what connecting means is the
   * app's, so it fits any sign-in backend.
   * @param {ConnectedAccountsProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderConnectedAccounts(props)
  },

  /**
   * Renders the section, its optional title and the accounts.
   * @param {ConnectedAccountsProps} props
   * @returns {TemplateResult}
   */
  renderConnectedAccounts(props) {
    const { id = DEFAULT_ID, title, accounts = [], className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<section
      id=${id}
      class=${classMap({ "iw-connected-accounts": true, ...extraClasses })}
      aria-labelledby=${title ? `${id}-title` : nothing}
    >
      ${this.renderTitle(props)}
      ${accounts.map((account) => this.renderAccount(props, account))}
    </section>`
  },

  /**
   * Renders the optional title, which names the section.
   * @param {ConnectedAccountsProps} props
   * @returns {TemplateResult | null}
   */
  renderTitle({ id = DEFAULT_ID, title }) {
    return when(
      title,
      () =>
        html`<h2 id=${`${id}-title`} class="iw-connected-accounts-title">
          ${title}
        </h2>`,
    )
  },

  /**
   * Renders one account as a switch, with its logo, its name and, once
   * connected, which of the person's accounts it is.
   * @param {ConnectedAccountsProps} props
   * @param {ConnectedAccount} account
   * @returns {TemplateResult}
   */
  renderAccount({ isDisabled = false, onConnect, onDisconnect }, account) {
    const label = account.icon
      ? html`${Icon.render({ icon: account.icon })} ${account.label}`
      : account.label
    return Switch.render({
      label,
      description: account.detail,
      labelPlacement: "start",
      isFullWidth: true,
      isChecked: account.isConnected,
      isDisabled: isDisabled || Boolean(account.isDisabled),
      onChange: () =>
        account.isConnected
          ? onDisconnect?.(account.id)
          : onConnect?.(account.id),
    })
  },
}
