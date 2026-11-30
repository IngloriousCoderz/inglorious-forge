/** The order things are drawn in: by `layer`, then by `y`, then back (high `z`) to front. */
export function drawOrder(
  a: { layer?: number; position: readonly number[] },
  b: { layer?: number; position: readonly number[] },
): number
