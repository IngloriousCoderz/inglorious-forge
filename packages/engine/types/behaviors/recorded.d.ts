import type { RecordedSession, ReplayProgress } from "../core/recorder"
import type { Decorator, Entity, Handler } from "../index"

export interface RecordedEntity extends Entity {
  /** Where a replay is, and whether it is over; null when not replaying. */
  replay?: (ReplayProgress & { over?: boolean }) | null
}

export interface RecordedOptions<
  TEntity extends RecordedEntity = RecordedEntity,
  About = unknown,
  Input = unknown,
> {
  /** The simulation's turn, or null while there is none. */
  turn(entity: TEntity): number | null
  /** The simulation's state, fingerprinted where a run ends. */
  state(entity: TEntity): unknown
  /** What it takes to start the simulation again. */
  about(entity: TEntity): About
  /** What the player did before this turn; null for nothing. */
  input(entity: TEntity): Input | null
  /** Puts a recorded input in place of the player's; undefined where nothing was done. */
  useInput(entity: TEntity, input: Input | undefined): void
  /** Starts the simulation of a recorded run. */
  replayRun(entity: TEntity, about: About): void
  /** Events after which a new run starts, besides `create`. */
  startsRun?: string[]
  /** Whether the game can play a session's runs. */
  isPlayable?(session: RecordedSession<About, Input>): boolean
  format?: string
  build?: string
  /** The start of a saved file's name. */
  name?: string
  /** Where to keep the session in local storage, carried on when the page opens again. */
  storageKey?: string
}

/**
 * Records an entity holding a deterministic simulation turned on `tick`, and plays
 * recordings back. Put it last in the type's behaviors.
 */
export function recorded<
  TEntity extends RecordedEntity = RecordedEntity,
  About = unknown,
  Input = unknown,
>(
  options: RecordedOptions<TEntity, About, Input>,
): Decorator<
  // and a handler for each of `startsRun`
  Record<string, Handler<TEntity, unknown>> & {
    create: Handler<TEntity, unknown>
    tick: Handler<TEntity, number>
    recordingSave: Handler<TEntity, unknown>
    replayLoad: Handler<TEntity, RecordedSession<About, Input>>
    replayStop: Handler<TEntity, unknown>
  }
>
