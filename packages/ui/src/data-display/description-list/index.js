/**
 * @typedef {import('../../../types/data-display/description-list').DescriptionListProps} DescriptionListProps
 * @typedef {import('../../../types/data-display/description-list').DescriptionListItem} DescriptionListItem
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"

export const DescriptionList = {
  /**
   * Renders labels and their values, such as a profile's details: a `<dl>`
   * with a row for each, the label at the start and the value at the end. A
   * value with `href` is a link; an empty one shows `emptyValue`. A long value
   * is cut to one line, unless `isWrapping`.
   * @param {DescriptionListProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const { items = [], isWrapping = false, className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<dl
      class=${classMap({
        "iw-description-list": true,
        "iw-description-list-wrapping": isWrapping,
        ...extraClasses,
      })}
    >
      ${items.map((item) => this.renderItem(props, item))}
    </dl>`
  },

  /**
   * Renders one label and its value.
   * @param {DescriptionListProps} props
   * @param {DescriptionListItem} item
   * @returns {TemplateResult}
   */
  renderItem({ emptyValue = "—" }, item) {
    const isEmpty = item.value == null || item.value === ""
    const value = isEmpty ? emptyValue : item.value
    return html`<div class="iw-description-list-item">
      <dt class="iw-description-list-label">${item.label}</dt>
      <dd class="iw-description-list-value">
        ${
          item.href && !isEmpty
            ? html`<a
                class="iw-description-list-link"
                href=${item.href}
                target=${item.isExternal ? "_blank" : nothing}
                rel=${item.isExternal ? "noopener" : nothing}
                >${value}</a
              >`
            : value
        }
      </dd>
    </div>`
  },
}
