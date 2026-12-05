import { playSound } from "@inglorious/engine/behaviors/audio.js"

// The ball says what happened to it; what that sounds like is decided here.
export const Audio = {
  playerScore(entity) {
    playSound(entity, "score")
  },

  ballWallHit(entity) {
    playSound(entity, "wallHit")
  },

  ballPaddleHit(entity) {
    playSound(entity, "paddleHit")
  },
}
