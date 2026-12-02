const NO_TIME = 0
const DONE = 1
const LAST = -1

/**
 * How long a timeline lasts: the sum of its phases' seconds.
 *
 * @param {Record<string, number>} phases - Each phase's name and seconds, in order.
 * @returns {number} Seconds.
 */
export function durationOf(phases) {
  return Object.values(phases).reduce((sum, seconds) => sum + seconds, NO_TIME)
}

/**
 * Where a timeline is after `time` seconds: which phase, and how far into it
 * (`progress`, 0 to 1). Phases follow each other in the order they are written,
 * so a cutscene reads as its script: `{ closeIn: 1, look: 0.5, pullBack: 1 }`.
 * Past the end it stays on the last phase, finished, with `isDone` set.
 *
 * @param {Record<string, number>} phases - Each phase's name and seconds, in order.
 * @param {number} time - Seconds since the timeline began.
 * @returns {{ name: string, progress: number, isDone: boolean }}
 */
export function phaseAt(phases, time) {
  const entries = Object.entries(phases)
  let start = NO_TIME
  for (const [name, seconds] of entries) {
    if (time < start + seconds) {
      const progress = Math.max(NO_TIME, (time - start) / seconds)
      return { name, progress, isDone: false }
    }
    start += seconds
  }
  const [last] = entries.at(LAST) ?? []
  return { name: last, progress: DONE, isDone: true }
}
