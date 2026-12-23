import type { TemplateResult } from "@inglorious/web"

import type { IconData } from "../data-display/icon"
import type { Renderable } from "../shared/renderable"

/** An outside account the person can sign in with. */
export interface ConnectedAccount {
  /** What `onConnect` and `onDisconnect` receive, such as `"google"`. */
  id: string
  /** Its name, such as "Google". */
  label: Renderable
  /** Its logo. */
  icon?: IconData
  /** Which of the person's accounts it is, such as its email, once connected. */
  detail?: string | TemplateResult
  isConnected: boolean
  /** Keeps its switch as it is, such as for the last way left to sign in. */
  isDisabled?: boolean
}

export interface ConnectedAccountsProps {
  /** Prefixes the title's id. Defaults to `"iw-connected-accounts"`. */
  id?: string
  type?: string
  /** Names the section, such as "Connected accounts". */
  title?: TemplateResult | string | number
  accounts?: ConnectedAccount[]
  /** Disables every switch, such as while a change is on its way. */
  isDisabled?: boolean
  className?: string
  onConnect?: (id: string) => void
  onDisconnect?: (id: string) => void
  [key: string]: unknown
}

export type ConnectedAccountsType = {
  render(props: ConnectedAccountsProps): TemplateResult
  renderConnectedAccounts(props: ConnectedAccountsProps): TemplateResult
  renderTitle(props: ConnectedAccountsProps): TemplateResult | null
  renderAccount(
    props: ConnectedAccountsProps,
    account: ConnectedAccount,
  ): TemplateResult
}

export declare const ConnectedAccounts: ConnectedAccountsType
