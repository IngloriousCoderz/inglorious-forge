/**
 * @typedef {import('../../../types/patterns/notification-preferences').NotificationPreferencesProps} NotificationPreferencesProps
 * @typedef {import('../../../types/patterns/notification-preferences').NotificationGroup} NotificationGroup
 * @typedef {import('../../../types/patterns/notification-preferences').NotificationKind} NotificationKind
 * @typedef {import('@inglorious/web').TemplateResult} TemplateResult
 */

import { html, nothing } from "@inglorious/web"
import { classMap } from "@inglorious/web/directives/class-map"
import { when } from "@inglorious/web/directives/when"

import { Checkbox } from "../../controls/checkbox/index.js"

const DEFAULT_ID = "iw-notification-preferences"
const ALL = "all"

export const NotificationPreferences = {
  /**
   * Renders which notifications arrive on which channel, such as email and
   * push: a row for each kind, in groups, and a column for each channel. The
   * first row, "all", turns a whole channel off. The app keeps what is
   * muted, per channel, and changes it in `onChange`.
   * @param {NotificationPreferencesProps} props
   * @returns {TemplateResult}
   */
  render(props) {
    return this.renderNotificationPreferences(props)
  },

  /**
   * Renders the section, its title, its hint and the table.
   * @param {NotificationPreferencesProps} props
   * @returns {TemplateResult}
   */
  renderNotificationPreferences(props) {
    const { id = DEFAULT_ID, title, hint, className = "" } = props
    const extraClasses = Object.fromEntries(
      className
        .split(/\s+/)
        .filter(Boolean)
        .map((name) => [name, true]),
    )

    return html`<section
      id=${id}
      class=${classMap({
        "iw-notification-preferences": true,
        ...extraClasses,
      })}
      aria-labelledby=${title ? `${id}-title` : nothing}
    >
      ${when(
        title,
        () =>
          html`<h2
            id=${`${id}-title`}
            class="iw-notification-preferences-title"
          >
            ${title}
          </h2>`,
      )}
      ${when(
        hint,
        () => html`<p class="iw-notification-preferences-hint">${hint}</p>`,
      )}
      ${this.renderTable(props)}
    </section>`
  },

  /**
   * Renders the table: the channels' heads, the "all" row, then the groups.
   * @param {NotificationPreferencesProps} props
   * @returns {TemplateResult}
   */
  renderTable(props) {
    const {
      channels = [],
      groups = [],
      hasAllRow = true,
      allLabel = "All notifications",
      kindsLabel = "Notification",
    } = props
    return html`<table class="iw-notification-preferences-table">
      <thead>
        <tr>
          <th scope="col" class="iw-notification-preferences-kind">
            <span class="iw-notification-preferences-hidden"
              >${kindsLabel}</span
            >
          </th>
          ${channels.map(
            (channel) =>
              html`<th scope="col" class="iw-notification-preferences-channel">
                ${channel.label}
              </th>`,
          )}
        </tr>
      </thead>
      ${when(
        hasAllRow,
        () =>
          html`<tbody>
            ${this.renderKind(props, { id: ALL, label: allLabel })}
          </tbody>`,
      )}
      ${groups.map((group) => this.renderGroup(props, group))}
    </table>`
  },

  /**
   * Renders a group: its label, if it has one, then a row for each kind.
   * @param {NotificationPreferencesProps} props
   * @param {NotificationGroup} group
   * @returns {TemplateResult}
   */
  renderGroup(props, group) {
    const { channels = [] } = props
    return html`<tbody>
      ${when(
        group.label,
        () =>
          html`<tr class="iw-notification-preferences-group">
            <th scope="colgroup" colspan=${channels.length + 1}>
              ${group.label}
            </th>
          </tr>`,
      )}
      ${group.kinds.map((kind) => this.renderKind(props, kind))}
    </tbody>`
  },

  /**
   * Renders a kind's row, with a checkbox for each channel, on while it
   * arrives there, and none on the channels it never uses. A channel muted
   * for all keeps its kinds off.
   * @param {NotificationPreferencesProps} props
   * @param {NotificationKind} kind
   * @returns {TemplateResult}
   */
  renderKind(props, kind) {
    const { channels = [], muted = {}, isDisabled = false, onChange } = props
    return html`<tr>
      <th scope="row" class="iw-notification-preferences-kind">
        ${kind.label}
      </th>
      ${channels.map((channel) => {
        if (kind.channels && !kind.channels.includes(channel.id)) {
          return html`<td class="iw-notification-preferences-check"></td>`
        }
        const mutedKinds = muted[channel.id] ?? []
        const isAllMuted = mutedKinds.includes(ALL)
        const isOn = !isAllMuted && !mutedKinds.includes(kind.id)
        return html`<td class="iw-notification-preferences-check">
          ${Checkbox.render({
            "aria-label": `${kind.label}: ${channel.label}`,
            isChecked: isOn,
            isDisabled: isDisabled || (kind.id !== ALL && isAllMuted),
            onChange: (isChecked) =>
              onChange?.({
                channel: channel.id,
                kind: kind.id,
                isOn: isChecked,
              }),
          })}
        </td>`
      })}
    </tr>`
  },
}
