import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

/** A way notifications arrive, such as email or push. */
export interface NotificationChannel {
  /** What `muted` is keyed by and `onChange` receives, such as `"email"`. */
  id: string
  label: string
}

/** A kind of notification, such as a new message. */
export interface NotificationKind {
  /** What `muted` lists and `onChange` receives. Never `"all"`. */
  id: string
  label: string
  /** The ids of the channels it can arrive on, every channel by default. The
   * others show no checkbox. */
  channels?: string[]
}

/** Kinds shown together, under a label if they have one. */
export interface NotificationGroup {
  id: string
  label?: Renderable
  kinds: NotificationKind[]
}

/** A checkbox turned on or off. `kind` is `"all"` for the whole channel. */
export interface NotificationPreferenceChange {
  channel: string
  kind: string
  isOn: boolean
}

export interface NotificationPreferencesProps {
  /** Prefixes the title's id. Defaults to `"iw-notification-preferences"`. */
  id?: string
  type?: string
  title?: Renderable
  hint?: Renderable
  channels?: NotificationChannel[]
  groups?: NotificationGroup[]
  /** The muted kinds of each channel by its id; `"all"` mutes every kind. */
  muted?: Record<string, string[]>
  /** Shows the row that mutes a whole channel. Defaults to `true`. */
  hasAllRow?: boolean
  /** Defaults to `"All notifications"`. */
  allLabel?: string
  /** Names the kinds' column for assistive tech. Defaults to `"Notification"`. */
  kindsLabel?: string
  /** Disables every checkbox, such as while saving. */
  isDisabled?: boolean
  className?: string
  onChange?: (change: NotificationPreferenceChange) => void
  [key: string]: unknown
}

export type NotificationPreferencesType = {
  render(props: NotificationPreferencesProps): TemplateResult
  renderNotificationPreferences(
    props: NotificationPreferencesProps,
  ): TemplateResult
  renderTable(props: NotificationPreferencesProps): TemplateResult
  renderGroup(
    props: NotificationPreferencesProps,
    group: NotificationGroup,
  ): TemplateResult
  renderKind(
    props: NotificationPreferencesProps,
    kind: NotificationKind,
  ): TemplateResult
}

export declare const NotificationPreferences: NotificationPreferencesType
