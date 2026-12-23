/**
 * @typedef {import('../../../types/patterns/passkey-list').PasskeyListProps} PasskeyListProps
 * @typedef {import('../../../types/patterns/passkey-list').PasskeyListItem} PasskeyListItem
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"

const DEFAULT_ID = "iw-passkey-list"

export const PasskeyList = {
  /**
   * Renders the passkeys of an account, each with when it was added and a
   * button that removes it, and a button that adds one from this device.
   * The app does the adding and removing in `onAdd` and `onRemove`, with
   * whatever backend keeps its passkeys.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderPasskeyList(props)
  },

  /**
   * Renders the section and composes its pieces.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult}
   */
  renderPasskeyList(props) {
    const { id = DEFAULT_ID, title, className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<section
      id=${id}
      class=${classMap({ "iw-passkey-list": true, ...extraClasses })}
      aria-labelledby=${title ? `${id}-title` : nothing}
    >
      ${this.renderTitle(props)} ${this.renderHint(props)}
      ${this.renderPasskeys(props)} ${this.renderAdd(props)}
    </section>`
  },

  /**
   * Renders the optional title, which names the section.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult | null}
   */
  renderTitle({ id = DEFAULT_ID, title }) {
    return when(
      title,
      () =>
        html`<h2 id=${`${id}-title`} class="iw-passkey-list-title">
          ${title}
        </h2>`,
    )
  },

  /**
   * Renders the optional hint, such as what a passkey is.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult | null}
   */
  renderHint({ hint }) {
    return when(hint, () => html`<p class="iw-passkey-list-hint">${hint}</p>`)
  },

  /**
   * Renders the passkeys, or `emptyText` without any.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult}
   */
  renderPasskeys(props) {
    const { passkeys = [], emptyText = "No passkeys yet" } = props
    if (!passkeys.length) {
      return html`<p class="iw-passkey-list-empty">${emptyText}</p>`
    }
    return html`<ul class="iw-passkey-list-items">
      ${passkeys.map((passkey) => this.renderPasskey(props, passkey))}
    </ul>`
  },

  /**
   * Renders one passkey: its name, when it was added, and the remove button.
   * @param {PasskeyListProps} props
   * @param {PasskeyListItem} passkey
   * @returns {TemplateResult}
   */
  renderPasskey(
    {
      defaultName = "Passkey",
      formatCreated = formatCreatedDefault,
      removeLabel = "Remove",
      isDisabled = false,
      onRemove,
    },
    passkey,
  ) {
    return html`<li class="iw-passkey-list-item">
      <div class="iw-passkey-list-text">
        <span class="iw-passkey-list-name">${passkey.name ?? defaultName}</span>
        <span class="iw-passkey-list-date">
          ${formatCreated(new Date(passkey.createdAt))}
        </span>
      </div>
      ${Button.render({
        children: removeLabel,
        variant: "ghost",
        color: "error",
        size: "sm",
        isDisabled,
        onClick: () => onRemove?.(passkey.id),
      })}
    </li>`
  },

  /**
   * Renders the button that adds a passkey, when there is `onAdd`. Once
   * added, `addedText` takes its place: a device keeps one passkey per
   * account.
   * @param {PasskeyListProps} props
   * @returns {TemplateResult | null}
   */
  renderAdd({
    addLabel = "Add a passkey",
    addedText = "Passkey added",
    isAdded = false,
    isDisabled = false,
    onAdd,
  }) {
    if (isAdded) return html`<p class="iw-passkey-list-added">${addedText}</p>`
    if (!onAdd) return null
    return Button.render({
      children: addLabel,
      variant: "outline",
      isFullWidth: true,
      isDisabled,
      onClick: onAdd,
    })
  },
}

function formatCreatedDefault(date) {
  return `Added on ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date)}`
}
