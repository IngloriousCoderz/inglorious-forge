/**
 * @typedef {import('../../../types/controls/checkbox').CheckboxProps} CheckboxProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { spread } from "@inglorious/web/directives/spread"
import { when } from "@inglorious/web/directives/when"

import { liveBoolean } from "../../shared/live-boolean.js"

export const Checkbox = {
  /**
   * Renders a labeled checkbox for boolean input.
   * Supports disabled/required states plus size and color variants.
   * @param {CheckboxProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      id,
      type, // eslint-disable-line no-unused-vars
      name = "",
      label = "",
      description,
      media,
      variant = "default",
      isChecked = false,
      isDisabled = false,
      isRequired = false,
      color = "primary",
      size = "md",
      onChange,
      ...rest
    } = props

    const inputId = id || name
    const text = html`<span class="iw-checkbox-label"
      >${label}${when(
        label && isRequired,
        () =>
          html`<span class="iw-checkbox-required" aria-hidden="true">*</span>`,
      )}</span
    >`

    const classes = {
      "iw-checkbox": true,
      "iw-checkbox-disabled": isDisabled,
      "iw-checkbox-card": variant === "card",
      [`iw-checkbox-${color}`]: color !== "primary",
      [`iw-checkbox-${size}`]: size !== "md",
    }

    return html`
      <label class=${classMap(classes)}>
        <input
          id=${inputId || nothing}
          class="iw-checkbox-input"
          type="checkbox"
          name=${name}
          ?checked=${isChecked}
          ${liveBoolean("checked", isChecked)}
          ?disabled=${isDisabled}
          ?required=${isRequired}
          @change=${(event) => onChange?.(event.target.checked)}
          ${spread(rest)}
        />
        ${when(
          description || media,
          () =>
            html`<span class="iw-checkbox-text">
              ${when(
                media,
                () => html`<span class="iw-checkbox-media">${media}</span>`,
              )}
              ${text}
              ${when(
                description,
                () =>
                  html`<span class="iw-checkbox-description"
                    >${description}</span
                  >`,
              )}
            </span>`,
          () => text,
        )}
      </label>
    `
  },
}
