/**
 * @typedef {import('../../../types/controls/switch').SwitchProps} SwitchProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { spread } from "@inglorious/web/directives/spread"
import { when } from "@inglorious/web/directives/when"

import { liveBoolean } from "../../shared/live-boolean.js"

export const Switch = {
  /**
   * Renders a toggle switch backed by a checkbox input, which `role="switch"`
   * has assistive tech announce as on/off rather than checked.
   * Use it for boolean settings with optional labels and disabled state.
   * `labelPlacement: "start"` puts the label before the track, as in a
   * settings row, and `isFullWidth` spreads them to the row's ends.
   * @param {SwitchProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      id,
      type, // eslint-disable-line no-unused-vars
      name = "",
      label = "",
      description,
      isChecked = false,
      isDisabled = false,
      color = "primary",
      size = "md",
      labelPlacement = "end",
      isFullWidth = false,
      onChange,
      ...rest
    } = props

    const inputId = id || name

    const classes = {
      "iw-switch": true,
      [`iw-switch-${color}`]: color !== "primary",
      [`iw-switch-${size}`]: size !== "md",
      "iw-switch-disabled": isDisabled,
      "iw-switch-label-start": labelPlacement === "start",
      "iw-switch-full-width": isFullWidth,
    }

    return html`
      <label class=${classMap(classes)}>
        <input
          id=${inputId || nothing}
          class="iw-switch-input"
          type="checkbox"
          role="switch"
          name=${name}
          ?checked=${isChecked}
          ${liveBoolean("checked", isChecked)}
          ?disabled=${isDisabled}
          @change=${(event) => onChange?.(event.target.checked)}
          ${spread(rest)}
        />
        <span class="iw-switch-track" aria-hidden="true">
          <span class="iw-switch-thumb"></span>
        </span>
        ${when(
          description,
          () =>
            html`<span class="iw-switch-text">
              ${when(label, () => html`<span class="iw-switch-label">${label}</span>`)}
              <span class="iw-switch-description">${description}</span>
            </span>`,
          () =>
            when(
              label,
              () => html`<span class="iw-switch-label">${label}</span>`,
            ),
        )}
      </label>
    `
  },
}
