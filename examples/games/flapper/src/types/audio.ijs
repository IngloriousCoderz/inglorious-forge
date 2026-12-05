import { playSound } from "@inglorious/engine/behaviors/audio.js"

// What the game's events sound like, decided here rather than where they happen.
export const Audio = {
  birdFlap(entity) {
    playSound(entity, "jump")
  },

  pipeScored(entity) {
    playSound(entity, "score")
  },

  birdHit(entity) {
    playSound(entity, "explosion")
    playSound(entity, "hurt")
  },
}
