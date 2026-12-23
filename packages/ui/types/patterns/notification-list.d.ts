import type { TemplateResult } from "@inglorious/web"

import type { IconData } from "../data-display/icon"
import type { Renderable } from "../shared/renderable"

/** A notification in the inbox. */
export interface NotificationListItem {
  /** What `onOpen` receives. */
  id: string
  /** What happened, such as "Ada replied to you". */
  title: Renderable
  icon?: IconData
  /** When it happened. */
  time?: Date | string | number | null
  isRead: boolean
}

export interface NotificationListProps {
  type?: string
  items?: NotificationListItem[]
  /** Defaults to `"No notifications"`. */
  emptyText?: Renderable
  /** When a notification happened. Defaults to a medium date and a short time, in the runtime's language. */
  formatTime?: (date: Date) => string
  /** Announced for the dot of an unread one. Defaults to `"Unread"`. */
  unreadLabel?: string
  /** Defaults to `"Mark all as read"`. */
  markAllLabel?: Renderable
  /** Disables the mark-all button, such as while it's on its way. */
  isDisabled?: boolean
  className?: string
  onOpen?: (id: string) => void
  /** Marks every notification read. Without it, there is no button. */
  onMarkAllRead?: () => void
  [key: string]: unknown
}

export type NotificationListType = {
  render(props: NotificationListProps): TemplateResult
  renderNotificationList(props: NotificationListProps): TemplateResult
  renderMarkAll(props: NotificationListProps): TemplateResult | symbol
  renderItem(
    props: NotificationListProps,
    item: NotificationListItem,
  ): TemplateResult
}

export declare const NotificationList: NotificationListType
