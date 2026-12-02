import { fingerprint } from "@inglorious/utils/data-structures/object.js"

const FORMAT_VERSION = 1
const NO_TICKS = 0
const FIRST_RUN = 0
const COUNT_FROM = 1 // runs are counted from 1 for people
const NONE = 0

/**
 * Records a deterministic simulation as what was done to it, turn by turn, and plays
 * a recording back.
 *
 * A simulation that turns in fixed steps, with all its randomness in its own state
 * (see `createRng`), gives the same state again from the same start and the same
 * inputs at the same turns. So a game need not be recorded as states, only as how
 * each run started and what the player did: small enough to save as a file, and to
 * watch again at any speed.
 *
 * A session is every run played since the recorder was made or reset, a run being
 * one simulation from its start: `about` is whatever the game needs to create it
 * again (a level, a seed), `inputs` maps a turn to what was done before it, and
 * `ticks` and `fingerprint` (see `fingerprint`) are where it ended, so a replay can
 * tell whether it reached the same state. A recording made before a rule changed no
 * longer does, and is better reported than trusted.
 *
 * Keep the recorder outside the game's state: it grows all game long, and a store
 * that copies state on every event would copy it too.
 *
 * @param {Object} [options]
 * @param {string} [options.format] - What the recordings are, written in each session and checked by `isSession`.
 * @param {string} [options.build] - Which build of the game made them, for whoever reads the file.
 */
export function createRecorder({ format = "recording", build } = {}) {
  let runs = []
  let current = null
  let replay = null

  return {
    /** Forgets every run and stops any replay. */
    reset() {
      runs = []
      current = null
      replay = null
    },

    /**
     * Carries on `session`, saved earlier (by a page closed and opened again): its
     * runs come before the ones recorded from now on.
     */
    resume(session) {
      runs = [...session.runs, ...runs]
    },

    /** Starts recording a run, `about` being what it takes to start it again; not while replaying. */
    open(about) {
      if (replay) return
      current = { about, inputs: {}, ticks: NO_TICKS, fingerprint: null }
    },

    /** Notes what was done before turn `tick` of the run being recorded; nothing is noted for nothing. */
    record(tick, input) {
      if (current && input != null) current.inputs[tick] = input
    },

    /** Ends the run being recorded at turn `tick`, in `state`; a run where no turn passed is dropped. */
    close(tick, state) {
      if (!current) return
      if (tick > NO_TICKS) runs.push(ended(current, tick, state))
      current = null
    },

    /** Every run so far, as plain data to save; the one being recorded ends at turn `tick`, in `state`. */
    session(tick, state) {
      const open =
        current && tick > NO_TICKS ? [ended(current, tick, state)] : []
      return {
        format,
        version: FORMAT_VERSION,
        build,
        recordedAt: new Date().toISOString(),
        runs: [...runs, ...open],
      }
    },

    /** Plays `session` back, returning its first run; nothing is recorded meanwhile. */
    load(session) {
      replay = { runs: session.runs, index: FIRST_RUN, diverged: NONE }
      return replay.runs[FIRST_RUN]
    },

    /** The run being played back, or null. */
    replayed() {
      return replay?.runs[replay.index] ?? null
    },

    /** What was done before turn `tick` of the run being played back, if anything. */
    input(tick) {
      return replay?.runs[replay.index]?.inputs[tick]
    },

    /**
     * The run being played back has reached its last turn, in `state`: counts it as
     * diverged if that is not where it ended when recorded, and moves on to the next
     * run, which it returns (null after the last).
     */
    finish(state) {
      const run = replay.runs[replay.index]
      if (run.fingerprint !== fingerprint(state)) replay.diverged += 1
      replay.index += 1
      return replay.runs[replay.index] ?? null
    },

    /** Where the replay is: its run, from 1, how many there are, and how many diverged; null when none. */
    progress() {
      if (!replay) return null
      const { runs, index, diverged } = replay
      return { run: index + COUNT_FROM, runs: runs.length, diverged }
    },

    /** Stops playing back; what comes next is recorded again. */
    stop() {
      replay = null
    },
  }
}

/**
 * Whether `session` looks like one a recorder of `format` saved, with at least one
 * run. Whether its runs make sense for the game (a level that exists) is the game's
 * to check.
 *
 * @param {*} session - Anything, typically a parsed file.
 * @param {string} [format] - The recorder's format.
 * @returns {boolean}
 */
export function isSession(session, format = "recording") {
  return (
    session?.format === format &&
    session.version === FORMAT_VERSION &&
    Array.isArray(session.runs) &&
    session.runs.length > NONE &&
    session.runs.every(
      (run) =>
        run?.ticks > NO_TICKS &&
        Number.isInteger(run.ticks) &&
        typeof run.inputs === "object" &&
        run.inputs !== null,
    )
  )
}

function ended(run, ticks, state) {
  return { ...run, ticks, fingerprint: fingerprint(state) }
}
