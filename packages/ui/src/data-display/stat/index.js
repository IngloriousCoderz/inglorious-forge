/**
 * @typedef {import('../../../types/data-display/stat').StatProps} StatProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"

export const Stat = {
  /**
   * Renders a figure with its label under it, such as a count of orders. With
   * `onClick` it is a button, such as one that opens what it counts.
   * @param {StatProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const { value, label, className = "", onClick } = props
    const classes = classMap({
      "iw-stat": true,
      "iw-stat-clickable": Boolean(onClick),
      ...Object.fromEntries(
        className
          .split(/\s+/)
          .filter(Boolean)
          .map((name) => [name, true]),
      ),
    })
    const content = html`<span class="iw-stat-value">${value}</span>
      <span class="iw-stat-label">${label}</span>`

    return onClick
      ? html`<button type="button" class=${classes} @click=${onClick}>
          ${content}
        </button>`
      : html`<div class=${classes}>${content}</div>`
  },
}
