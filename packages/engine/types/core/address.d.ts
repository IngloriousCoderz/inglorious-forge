/** The last segment of the address's path, "" at the root. */
export function pageInAddress(): string

/** The value under `key` in the query, if it is one of `choices`, else `fallback`. */
export function choiceInAddress<T extends string>(
  key: string,
  choices: readonly T[],
  fallback: T,
): T

/** The whole number above zero under `key` in the query, else `fallback`. */
export function countInAddress(key: string, fallback: number): number

/** Notes `values` in the query, without reloading or adding to the history. */
export function noteInAddress(
  values: Record<string, string | number | boolean>,
): void

/** Notes `page` as the path's last segment, only in place of the root or one of `pages`. */
export function notePageInAddress(page: string, pages: readonly string[]): void
