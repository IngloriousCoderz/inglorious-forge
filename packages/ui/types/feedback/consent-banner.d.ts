import type { TemplateResult } from "@inglorious/web"

import type { Renderable } from "../shared/renderable"

export interface ConsentBannerProps {
  /** Prefixes the ids of the title and message. Defaults to `"iw-consent-banner"`. */
  id?: string
  type?: string
  isOpen?: boolean
  /** Names the banner, such as "Your privacy, your choice". */
  title?: TemplateResult | string | number
  /** What consent is asked for, and what saying yes means. */
  message?: TemplateResult | string | number
  /** Anything more under the message, such as a link to the policy. */
  children?: Renderable
  position?: "bottom-left" | "bottom-center" | "bottom-right"
  /** Defaults to `"Accept"`. */
  acceptLabel?: string
  /** Defaults to `"Reject"`. */
  rejectLabel?: string
  /** The close button's accessible name. Defaults to `"Close and reject"`. */
  closeLabel?: string
  className?: string
  onAccept?: () => void
  /** Called by the reject button and by the close button: closing rejects. */
  onReject?: () => void
  [key: string]: unknown
}

export type ConsentBannerType = {
  render(props: ConsentBannerProps): TemplateResult | null
  renderConsentBanner(props: ConsentBannerProps): TemplateResult | null
  renderClose(props: ConsentBannerProps): TemplateResult
  renderTitle(props: ConsentBannerProps): TemplateResult | null
  renderMessage(props: ConsentBannerProps): TemplateResult
  renderActions(props: ConsentBannerProps): TemplateResult
}

export declare const ConsentBanner: ConsentBannerType
