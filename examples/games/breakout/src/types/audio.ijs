import { playSound } from "@inglorious/engine/behaviors/audio.js"

/**
 * What the game sounds like. Every other entity only says what happened -- a wall hit,
 * a life lost, a menu moved -- and what each of those sounds like is decided here, in
 * one place, the way the original's sound table is.
 */
export const Audio = {
  // The music runs under every screen and is never stopped, so nothing starts or ends
  // it but the game itself: it begins when the game does.
  start(entity) {
    playSound(entity, "music")
  },

  // Moving between the menu items plays a sound, once per move rather than once per key,
  // because both arrows share the one handler in the original too.
  menuItemChange(entity) {
    playSound(entity, "paddleHit")
  },

  menuItemChoose(entity) {
    playSound(entity, "confirm")
  },

  paddleChoose(entity) {
    playSound(entity, "confirm")
  },

  // The original plays a different sound for pressing into either end of the paddles.
  paddleSkinChange(entity) {
    playSound(entity, "select")
  },

  paddleSkinRefuse(entity) {
    playSound(entity, "noSelect")
  },

  // Both ways, pausing and resuming, as the original does.
  pause(entity) {
    playSound(entity, "pause")
  },

  resume(entity) {
    playSound(entity, "pause")
  },

  ballWallHit(entity) {
    playSound(entity, "wallHit")
  },

  ballPaddleHit(entity) {
    playSound(entity, "paddleHit")
  },

  brickHit(entity) {
    playSound(entity, "brickHit")
  },

  brickBreak(entity) {
    playSound(entity, "brickBroken")
  },

  lifeRecover(entity) {
    playSound(entity, "recover")
  },

  levelClear(entity) {
    playSound(entity, "victory")
  },

  ballLost(entity) {
    playSound(entity, "hurt")
  },

  highScoresLeave(entity) {
    playSound(entity, "wallHit")
  },

  highScoreEarn(entity) {
    playSound(entity, "highScore")
  },

  // Moving between the letters of a name sounds; scrolling a letter does not, as in the
  // original.
  letterSlotChange(entity) {
    playSound(entity, "select")
  },
}
