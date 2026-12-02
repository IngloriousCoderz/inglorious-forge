/** One run: how it started, what was done at each turn, and where it ended. */
export interface RecordedRun<About = unknown, Input = unknown> {
  about: About
  inputs: Record<number, Input>
  ticks: number
  fingerprint: number
}

/** Every run of a session, as saved. */
export interface RecordedSession<About = unknown, Input = unknown> {
  format: string
  version: number
  build?: string
  recordedAt: string
  runs: RecordedRun<About, Input>[]
}

/** Where a replay is: its run, from 1, how many there are, how many diverged. */
export interface ReplayProgress {
  run: number
  runs: number
  diverged: number
}

export interface Recorder<About = unknown, Input = unknown> {
  reset(): void
  resume(session: RecordedSession<About, Input>): void
  open(about: About): void
  record(tick: number, input: Input | null | undefined): void
  close(tick: number, state: unknown): void
  session(tick: number, state: unknown): RecordedSession<About, Input>
  load(session: RecordedSession<About, Input>): RecordedRun<About, Input>
  replayed(): RecordedRun<About, Input> | null
  input(tick: number): Input | undefined
  finish(state: unknown): RecordedRun<About, Input> | null
  progress(): ReplayProgress | null
  stop(): void
}

/** Records a deterministic simulation as its inputs by turn, and plays a recording back. */
export function createRecorder<About = unknown, Input = unknown>(options?: {
  format?: string
  build?: string
}): Recorder<About, Input>

/** Whether a value looks like a session a recorder of `format` saved. */
export function isSession(
  session: unknown,
  format?: string,
): session is RecordedSession
