import { fleeSteering } from "./flee.js"
import { predict } from "./pursue.js"
import { integrate } from "./steering.js"

export const DEFAULT_MAX_PREDICTION = 10

/**
 * Flees from where the target will be, predicting at most `maxPrediction`
 * seconds ahead (*AI for Games*, "Pursue and Evade").
 */
export function evadeSteering(
  entity,
  target,
  { maxPrediction = DEFAULT_MAX_PREDICTION } = {},
) {
  const position = predict(entity, target, maxPrediction)
  return position && fleeSteering(entity, { ...target, position })
}

export function evade(entity, target, dt, options) {
  return integrate(entity, evadeSteering(entity, target, options), dt)
}
