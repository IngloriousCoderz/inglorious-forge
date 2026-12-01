import {
  createRecorder,
  isSession,
} from "@inglorious/utils/data-structures/recorder.js"
import { saveJSON } from "@inglorious/utils/files.js"

const NO_TURNS = 0
const STAMP_START = 0
const STAMP_LENGTH = 19 // "2026-12-01T13:42:32", to the second

// One recorder per entity: kept outside the state, which the store copies on every
// event, while a recording grows all game long.
const recorders = new Map()

/**
 * Records an entity that holds a deterministic simulation, turned on `tick` (see the
 * `ticks` system), and plays a recording back: runs with what the player did at each
 * turn (see `createRecorder`). Put it last in the type's behaviors, so it wraps the
 * `tick` and the events that start a run.
 *
 * What the simulation is stays the game's, told through the options:
 *
 * - `turn(entity)`: the simulation's turn, or null while there is no simulation. A
 *   `tick` that leaves the turn as it was (the game held it still) records nothing.
 * - `state(entity)`: the simulation's state, whose fingerprint tells whether a replay
 *   ended where the recording did.
 * - `about(entity)`: what it takes to start the simulation again, as plain data.
 * - `input(entity)`: what the player did before this turn, read before `tick`; null
 *   for nothing.
 * - `useInput(entity, input)`: puts a recorded input in place of the player's before
 *   `tick`; `undefined` where nothing was done.
 * - `replayRun(entity, about)`: starts the simulation of a recorded run.
 * - `startsRun`: the events after which a new run starts (a level started again, a
 *   new seed); the one before ends where it was. Ignored while replaying, so a replay
 *   is not knocked off its runs. `create` always starts one.
 *
 * It handles `saveRecording` (the session so far, downloaded as a JSON file),
 * `replayLoad` (a session to play back, typically a file dropped on the page: see
 * `onDroppedJSON` and `engine.notify`; on success it notifies `replayStart`, for the
 * game to leave its menus) and `replayStop`. While replaying, `entity.replay` is
 * `{ run, runs, diverged, over }`, else null; once `over`, `tick` holds the simulation
 * still, and the player's input is still replaced by none.
 *
 * @param {Object} options
 * @param {(entity: Object) => number | null} options.turn
 * @param {(entity: Object) => *} options.state
 * @param {(entity: Object) => *} options.about
 * @param {(entity: Object) => *} options.input
 * @param {(entity: Object, input: *) => void} options.useInput
 * @param {(entity: Object, about: *) => void} options.replayRun
 * @param {string[]} [options.startsRun] - Events that start a new run, besides `create`.
 * @param {(session: Object) => boolean} [options.isPlayable] - Whether the game can play a session's runs (its levels still exist).
 * @param {string} [options.format] - What the recordings are; a session of another format is refused.
 * @param {string} [options.build] - Which build of the game made them.
 * @param {string} [options.name] - The start of a saved file's name, followed by the time.
 * @returns {Function} The behavior.
 */
export function recorded({
  turn,
  state,
  about,
  input,
  useInput,
  replayRun,
  startsRun = [],
  isPlayable = () => true,
  format = "recording",
  build,
  name = format,
}) {
  const recorderOf = (entity) => recorders.get(entity.id)

  /** Ends the run being recorded where the simulation is. */
  function close(entity) {
    recorderOf(entity).close(turn(entity) ?? NO_TURNS, state(entity))
  }

  /** Starts recording a run, if there is a simulation to record. */
  function open(entity) {
    if (turn(entity) != null) recorderOf(entity).open(about(entity))
  }

  function play(entity, run) {
    replayRun(entity, run.about)
    entity.replay = recorderOf(entity).progress()
  }

  return (type) => {
    const runStarters = Object.fromEntries(
      startsRun.map((event) => [
        event,
        (entity, payload, api) => {
          if (entity.replay) return
          close(entity)
          type[event]?.(entity, payload, api)
          open(entity)
        },
      ]),
    )

    return {
      ...runStarters,

      create(entity, payload, api) {
        recorders.set(entity.id, createRecorder({ format, build }))
        entity.replay = null
        type.create?.(entity, payload, api)
        open(entity)
      },

      tick(entity, dt, api) {
        if (entity.replay?.over) {
          useInput(entity, undefined) // the player's input is dropped, not saved up
          return
        }

        const before = turn(entity)
        if (before == null) {
          type.tick?.(entity, dt, api)
          return
        }

        const recorder = recorderOf(entity)
        const done = entity.replay ? null : input(entity)
        if (entity.replay) useInput(entity, recorder.input(before))

        type.tick?.(entity, dt, api)

        const after = turn(entity)
        if (after === before) return
        if (!entity.replay) {
          recorder.record(before, done)
          return
        }

        if (after < recorder.replayed().ticks) return
        const next = recorder.finish(state(entity))
        if (next) play(entity, next)
        else entity.replay = { ...recorder.progress(), over: true }
      },

      saveRecording(entity, payload, api) {
        type.saveRecording?.(entity, payload, api)
        const session = recorderOf(entity).session(
          turn(entity) ?? NO_TURNS,
          state(entity),
        )
        const stamp = session.recordedAt
          .slice(STAMP_START, STAMP_LENGTH)
          .replaceAll(":", "-")
        saveJSON(`${name}-${stamp}.json`, session)
      },

      replayLoad(entity, session, api) {
        type.replayLoad?.(entity, session, api)
        if (!isSession(session, format) || !isPlayable(session)) {
          console.warn(`Not a ${format} this game can play back`)
          return
        }
        close(entity)
        play(entity, recorderOf(entity).load(session))
        api.notify("replayStart")
      },

      replayStop(entity, payload, api) {
        type.replayStop?.(entity, payload, api)
        recorderOf(entity).stop()
        entity.replay = null
      },
    }
  }
}
