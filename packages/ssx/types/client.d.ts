import type { Store } from "@inglorious/store"

export interface I18nConfig {
  defaultLocale: string
  locales: string[]
  localeDetection?: boolean
}

export interface SiteHead {
  title?: string
  lang?: string
  meta?: Record<string, string>
}

export function getLocaleFromPath(pathname: string, config: I18nConfig): string

export function waitForLocale(store: Store, locale?: string): Promise<void>

/**
 * Remembers the locale the visitor chose, for `i18n.localeDetection`: every page they
 * open from now on moves to it. Client navigation to a page in another locale calls it
 * already; call it for a switch that stays on the page.
 */
export function saveLocale(locale: string): void

export function syncPageHead(
  store: Store,
  modules: Record<string, Record<string, unknown>>,
  site?: SiteHead,
): () => string | null
