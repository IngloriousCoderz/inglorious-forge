import type { TemplateResult } from "@inglorious/web"

/** A passkey of the account. */
export interface PasskeyListItem {
  /** What `onRemove` receives. */
  id: string
  /** Its name, if it has one. */
  name?: string | null
  /** When it was added. */
  createdAt: Date | string | number
  lastUsedAt?: Date | string | number | null
}

export interface PasskeyListProps {
  /** Prefixes the title's id. Defaults to `"iw-passkey-list"`. */
  id?: string
  type?: string
  /** Names the section, such as "Passkeys". */
  title?: TemplateResult | string | number
  /** Shown under the title, such as what a passkey is. */
  hint?: TemplateResult | string | number
  passkeys?: PasskeyListItem[]
  /** Shown without passkeys. Defaults to `"No passkeys yet"`. */
  emptyText?: string
  /** The name of a passkey without one. Defaults to `"Passkey"`. */
  defaultName?: string
  /** When a passkey was added. Defaults to `"Added on <date>"`, in the runtime's language. */
  formatCreated?: (date: Date) => string
  /** Defaults to `"Remove"`. */
  removeLabel?: string
  /** Defaults to `"Add a passkey"`. */
  addLabel?: string
  /** Shown in place of the add button once `isAdded`. Defaults to `"Passkey added"`. */
  addedText?: string
  /** A passkey was just added from this device, which keeps one per account. */
  isAdded?: boolean
  /** Disables the buttons, such as while a change is on its way. */
  isDisabled?: boolean
  className?: string
  /** Adds a passkey from this device. Without it, there is no add button. */
  onAdd?: () => void
  onRemove?: (id: string) => void
  [key: string]: unknown
}

export type PasskeyListType = {
  render(props: PasskeyListProps): TemplateResult
  renderPasskeyList(props: PasskeyListProps): TemplateResult
  renderTitle(props: PasskeyListProps): TemplateResult | null
  renderHint(props: PasskeyListProps): TemplateResult | null
  renderPasskeys(props: PasskeyListProps): TemplateResult
  renderPasskey(
    props: PasskeyListProps,
    passkey: PasskeyListItem,
  ): TemplateResult
  renderAdd(props: PasskeyListProps): TemplateResult | null
}

export declare const PasskeyList: PasskeyListType
