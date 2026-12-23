/**
 * @typedef {import('../../../types/patterns/notification-list').NotificationListProps} NotificationListProps
 * @typedef {import('../../../types/patterns/notification-list').NotificationListItem} NotificationListItem
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Button } from "../../controls/button/index.js"
import { Icon } from "../../data-display/icon/index.js"

export const NotificationList = {
  /**
   * Renders the notifications of an inbox, newest first as given: each with
   * its icon, what happened, when, and a dot while unread. Opening one calls
   * `onOpen`; with `onMarkAllRead` and something unread, a button above marks
   * them all. Where they come from, and what opening does, is the app's.
   * @param {NotificationListProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderNotificationList(props)
  },

  /**
   * Renders the mark-all button and the list, or `emptyText` without items.
   * @param {NotificationListProps} props
   * @returns {TemplateResult}
   */
  renderNotificationList(props) {
    const { items = [], emptyText = "No notifications", className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<div
      class=${classMap({ "iw-notification-list": true, ...extraClasses })}
    >
      ${props.onMarkAllRead ? this.renderMarkAll(props) : nothing}
      ${
        items.length
          ? html`<ul class="iw-notification-list-items">
              ${items.map((item) => this.renderItem(props, item))}
            </ul>`
          : html`<p class="iw-notification-list-empty">${emptyText}</p>`
      }
    </div>`
  },

  /**
   * Renders the button that marks every notification read, while one is
   * unread. Render it alone to place it elsewhere, such as in a header.
   * @param {NotificationListProps} props
   * @returns {TemplateResult | typeof nothing}
   */
  renderMarkAll({
    items = [],
    markAllLabel = "Mark all as read",
    isDisabled = false,
    onMarkAllRead,
  }) {
    if (!items.some((item) => !item.isRead)) return nothing
    return Button.render({
      children: markAllLabel,
      variant: "ghost",
      size: "sm",
      className: "iw-notification-list-mark-all",
      isDisabled,
      onClick: onMarkAllRead,
    })
  },

  /**
   * Renders one notification as a button that opens it.
   * @param {NotificationListProps} props
   * @param {NotificationListItem} item
   * @returns {TemplateResult}
   */
  renderItem(props, item) {
    const {
      unreadLabel = "Unread",
      formatTime = formatTimeDefault,
      onOpen,
    } = props
    const time = item.time == null ? null : new Date(item.time)
    return html`<li
      class=${classMap({
        "iw-notification-list-item": true,
        "iw-notification-list-item-unread": !item.isRead,
      })}
    >
      <button
        type="button"
        class="iw-notification-list-open"
        @click=${() => onOpen?.(item.id)}
      >
        ${when(
          item.icon,
          () =>
            html`<span class="iw-notification-list-icon"
              >${Icon.render({ icon: item.icon })}</span
            >`,
        )}
        <span class="iw-notification-list-text">
          <span class="iw-notification-list-title">${item.title}</span>
          ${when(
            time,
            () =>
              html`<time
                class="iw-notification-list-time"
                datetime=${time.toISOString()}
                >${formatTime(time)}</time
              >`,
          )}
        </span>
        ${when(
          !item.isRead,
          () =>
            html`<span class="iw-notification-list-dot"
              ><span class="iw-notification-list-hidden"
                >${unreadLabel}</span
              ></span
            >`,
        )}
      </button>
    </li>`
  },
}

function formatTimeDefault(date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date)
}
