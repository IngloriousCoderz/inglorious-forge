/** The value `spread()` returns, expanded by `html`, `svg` and `staticHtml`. */
export interface Spread {
  readonly props: Record<string, unknown>
}

/**
 * Spreads props on the element it is written in. Lowercase names with string,
 * number or boolean values become attributes, server-rendered too; every prop
 * is also applied in the browser, properties and style objects included.
 */
export function spread(props: Record<string, unknown>): Spread
