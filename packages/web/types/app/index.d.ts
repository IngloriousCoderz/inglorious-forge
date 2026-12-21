export declare function isNative(): boolean

/**
 * A path of the app as a link others can open: on the page's origin in a
 * browser, on `nativeOrigin` (the App Links domain) in a native app.
 */
export declare function appUrl(path: string, nativeOrigin?: string): string
