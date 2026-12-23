/**
 * @typedef {import('../../../types/patterns/update-required').UpdateRequiredProps} UpdateRequiredProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"

const DEFAULT_ID = "iw-update-required"

export const UpdateRequired = {
  /**
   * Renders the page that stands in for an app too old to keep running: a
   * logo, a title, why, and a button that updates it. Which versions are too
   * old, and where the update comes from, is the app's.
   * @param {UpdateRequiredProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderUpdateRequired(props)
  },

  /**
   * Renders the section and composes its pieces.
   * @param {UpdateRequiredProps} props
   * @returns {TemplateResult}
   */
  renderUpdateRequired(props) {
    const {
      id = DEFAULT_ID,
      logo,
      message = "This version of the app is no longer supported. Update it to keep going.",
      className = "",
    } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<section
      id=${id}
      class=${classMap({ "iw-update-required": true, ...extraClasses })}
      aria-labelledby=${`${id}-title`}
    >
      ${when(logo, () => html`<div class="iw-update-required-logo">${logo}</div>`)}
      ${this.renderTitle(props)}
      <p class="iw-update-required-message">${message}</p>
      ${this.renderUpdate(props)}
    </section>`
  },

  /**
   * Renders the title, an `h1` unless `titleElement` is `"h2"`.
   * @param {UpdateRequiredProps} props
   * @returns {TemplateResult}
   */
  renderTitle({
    id = DEFAULT_ID,
    title = "Time to update",
    titleElement = "h1",
  }) {
    return titleElement === "h2"
      ? html`<h2 id=${`${id}-title`} class="iw-update-required-title">
          ${title}
        </h2>`
      : html`<h1 id=${`${id}-title`} class="iw-update-required-title">
          ${title}
        </h1>`
  },

  /**
   * Renders the update button, if there is `onUpdate`.
   * @param {UpdateRequiredProps} props
   * @returns {TemplateResult | typeof nothing}
   */
  renderUpdate({ updateLabel = "Update", onUpdate }) {
    if (!onUpdate) return nothing
    return Button.render({
      children: updateLabel,
      color: "primary",
      isFullWidth: true,
      onClick: onUpdate,
    })
  },
}
