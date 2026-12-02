import { recorded, type RecordedEntity } from "../types/behaviors/recorded"

interface Sim extends RecordedEntity {
  sim: { turn: number; x: number } | null
  seed: number
  push: number
}

export const behavior = recorded<Sim, { seed: number }, { push: number }>({
  turn: (entity) => entity.sim?.turn ?? null,
  state: (entity) => entity.sim,
  about: (entity) => ({ seed: entity.seed }),
  input: (entity) => (entity.push ? { push: entity.push } : null),
  useInput(entity, input) {
    entity.push = input?.push ?? 0
  },
  replayRun(entity, { seed }) {
    entity.seed = seed
  },
  startsRun: ["reseed"],
  isPlayable: (session) => session.runs.every(({ about }) => about.seed > 0),
  format: "sim",
  storageKey: "sim/session",
})
