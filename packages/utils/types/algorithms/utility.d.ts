/**
 * The option with the highest score; on a tie, the first listed. `undefined`
 * without options.
 */
export function chooseByUtility<TOption extends string>(
  scores: Record<TOption, number>,
): TOption | undefined
