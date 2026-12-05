/**
 * Utility-based choice: score every option the entity has right now, take the
 * best. The simplest form of what Ian Millington, *AI for Games* (3rd ed., CRC
 * Press, 2019), chapter 5 "Decision Making", calls goal-oriented behavior's
 * simple selection, and Dave Mark's utility theory for game AI
 * (http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter09_An_Introduction_to_Utility_Theory.pdf).
 * Pairs with `fsm`: the chosen key is the next state.
 *
 * ```js
 * entity.state = chooseByUtility({
 *   wander: 0.25, // the fallback: a constant score
 *   forage: food ? 0.3 + hunger * 1.2 : 0,
 *   flee: enemy && !bold ? 0.5 + (1 - aggression) * 0.9 : 0,
 * })
 * ```
 *
 * Rejected: a decision tree, which answers "what do I do in this situation"
 * with fixed branches; scores let every option compete, and adding one doesn't
 * move the others.
 *
 * @param {Record<string, number>} scores - Each option's score.
 * @returns {string | undefined} The option with the highest score; on a tie, the
 *   first listed. `undefined` when there are no options.
 */
export function chooseByUtility(scores) {
  let best
  let bestScore = -Infinity

  for (const [option, score] of Object.entries(scores)) {
    if (score > bestScore) {
      best = option
      bestScore = score
    }
  }

  return best
}
