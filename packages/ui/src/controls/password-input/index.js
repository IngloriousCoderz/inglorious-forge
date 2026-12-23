/**
 * @typedef {import('../../../types/controls/password-input').PasswordInputProps} PasswordInputProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { nothing } from "@inglorious/web"

import { Icon } from "../../data-display/icon/index.js"
import { visibility, visibilityOff } from "../../shared/icons.js"
import { IconButton } from "../icon-button/index.js"
import { Input } from "../input/index.js"

export const PasswordInput = {
  /**
   * Renders an Input for a password, with a button that shows it as text
   * while `isVisible`. The button keeps the focus and the caret in the field.
   * @param {PasswordInputProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    const {
      isVisible = false,
      toggleLabel, // eslint-disable-line no-unused-vars
      onVisibilityToggle, // eslint-disable-line no-unused-vars
      ...rest
    } = props

    return Input.render({
      ...rest,
      inputType: isVisible ? "text" : "password",
      iconAfter: this.renderToggle(props),
    })
  },

  /**
   * Renders the button that shows or hides the password, if there is
   * `onVisibilityToggle`.
   * @param {PasswordInputProps} props
   * @returns {TemplateResult | typeof nothing}
   */
  renderToggle({
    isVisible = false,
    isDisabled = false,
    toggleLabel = "Show password",
    onVisibilityToggle,
  }) {
    if (!onVisibilityToggle) return nothing
    return IconButton.render({
      icon: Icon.render({ icon: isVisible ? visibilityOff : visibility }),
      ariaLabel: toggleLabel,
      isAriaPressed: isVisible,
      variant: "ghost",
      color: "secondary",
      shape: "round",
      size: "sm",
      isDisabled,
      onClick: (event) => {
        const input = event.currentTarget
          .closest(".iw-input-frame")
          ?.querySelector("input")
        onVisibilityToggle(!isVisible)
        if (input) requestAnimationFrame(() => keepCaret(input))
      },
    })
  },
}

function keepCaret(input) {
  input.focus()
  const end = input.value.length
  input.setSelectionRange(end, end)
}
