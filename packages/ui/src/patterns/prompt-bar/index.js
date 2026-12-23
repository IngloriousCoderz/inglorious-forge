/**
 * @typedef {import('../../../types/patterns/prompt-bar').PromptBarProps} PromptBarProps
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html } from "@inglorious/web"

import { Button } from "../../controls/button/index.js"
import { Snackbar } from "../../feedback/snackbar/index.js"

export const PromptBar = {
  /**
   * Renders a question in a Snackbar, such as whether to turn on push
   * notifications, with a button that agrees and one that declines. It
   * doesn't block the page: what each answer does is the app's.
   * @param {PromptBarProps} props
   * @returns {TemplateResult | null}
   */
  render(props) {
    const {
      isOpen = true,
      message,
      position = "bottom-center",
      className = "",
    } = props
    return Snackbar.render({
      isOpen,
      position,
      className: ["iw-prompt-bar", className].filter(Boolean).join(" "),
      message,
      action: this.renderActions(props),
    })
  },

  /**
   * Renders the two answers.
   * @param {PromptBarProps} props
   * @returns {TemplateResult}
   */
  renderActions({
    askLabel = "Allow",
    declineLabel = "Not now",
    onAsk,
    onDecline,
  }) {
    return html`<div class="iw-prompt-bar-actions">
      ${Button.render({
        children: askLabel,
        color: "primary",
        size: "sm",
        onClick: onAsk,
      })}
      ${Button.render({
        children: declineLabel,
        variant: "ghost",
        size: "sm",
        onClick: onDecline,
      })}
    </div>`
  },
}
