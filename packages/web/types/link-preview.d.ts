/** Whether a request comes from something that previews links. */
export declare function isPreviewAgent(userAgent?: string | null): boolean

export interface LinkPreview {
  title: string
  /** Collapsed and cut to 200 characters. */
  description?: string
  /** The page's own address. */
  url: string
  /** An absolute URL. */
  image?: string
  siteName?: string
  /** The page's language, `en` by default. */
  locale?: string
}

/**
 * The page a link preview reads: Open Graph and Twitter meta tags, `noindex`,
 * and the same text in its body.
 */
export declare function previewPage(preview: LinkPreview): string
