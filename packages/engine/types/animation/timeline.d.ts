/** Where a timeline is: the phase, how far into it (0 to 1), and whether the timeline is over. */
export interface Phase {
  name: string
  progress: number
  isDone: boolean
}

/** The seconds a timeline lasts: its phases' seconds added up. */
export function durationOf(phases: Record<string, number>): number

/** The phase a timeline of named phases, in order, is in after `time` seconds. */
export function phaseAt(phases: Record<string, number>, time: number): Phase
