/**
 * @typedef {import('../../../types/feedback/consent-banner').ConsentBannerProps} ConsentBannerProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { ref } from "@inglorious/web/directives/ref"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"
import { syncPopover } from "../../shared/top-layer.js"

const DEFAULT_ID = "iw-consent-banner"

export const ConsentBanner = {
  /**
   * Renders a non-blocking banner that asks for consent, such as to cookies or
   * analytics. Accept and reject look the same, and closing it rejects: the
   * banner never nudges toward yes. Pair it with `createAnalytics` from
   * `@inglorious/web/analytics`, whose entity's `isAsking` opens it.
   * A manual popover, so it shows in the top layer, above an open modal dialog.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult | null}
   */
  render(props) {
    return this.renderConsentBanner(props)
  },

  /**
   * Renders the banner's container and composes its pieces.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult | null}
   */
  renderConsentBanner(props) {
    const {
      id = DEFAULT_ID,
      isOpen = false,
      title,
      position = "bottom-right",
      className = "",
    } = props

    if (!isOpen) return null

    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<section
      id=${id}
      class=${classMap({
        "iw-consent-banner": true,
        [`iw-consent-banner-${position}`]: true,
        ...extraClasses,
      })}
      role="dialog"
      aria-modal="false"
      aria-labelledby=${title ? `${id}-title` : nothing}
      aria-describedby=${`${id}-message`}
      popover="manual"
      ${ref((element) => syncPopover(element, { isOpen: true }))}
    >
      ${this.renderClose?.(props)} ${this.renderTitle?.(props)}
      ${this.renderMessage?.(props)} ${this.renderActions?.(props)}
    </section>`
  },

  /**
   * Renders the close button, which rejects.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult}
   */
  renderClose({ closeLabel = "Close and reject", onReject }) {
    return html`<button
      type="button"
      class="iw-consent-banner-close"
      aria-label=${closeLabel}
      @click=${onReject}
    >
      ×
    </button>`
  },

  /**
   * Renders the optional title, which names the banner.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult | null}
   */
  renderTitle({ id = DEFAULT_ID, title }) {
    return when(
      title,
      () =>
        html`<h2 id=${`${id}-title`} class="iw-consent-banner-title">
          ${title}
        </h2>`,
    )
  },

  /**
   * Renders what consent is asked for, followed by any `children`, such as a
   * link to the policy or the choice already made.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult}
   */
  renderMessage({ id = DEFAULT_ID, message, children }) {
    return html`<div id=${`${id}-message`} class="iw-consent-banner-message">
      ${message} ${children}
    </div>`
  },

  /**
   * Renders reject and accept, styled the same.
   * @param {ConsentBannerProps} props
   * @returns {TemplateResult}
   */
  renderActions({
    acceptLabel = "Accept",
    rejectLabel = "Reject",
    onAccept,
    onReject,
  }) {
    return html`<div class="iw-consent-banner-actions">
      ${Button.render({
        variant: "outline",
        color: "primary",
        children: rejectLabel,
        onClick: onReject,
      })}
      ${Button.render({
        variant: "outline",
        color: "primary",
        children: acceptLabel,
        onClick: onAccept,
      })}
    </div>`
  },
}
