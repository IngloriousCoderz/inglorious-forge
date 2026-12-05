import { cappedDt } from "./max-dt.js"

export class AnimationFrameLoop {
  start(engine, msPerUpdate) {
    this._msPerUpdate = msPerUpdate
    this._previousTime = new Date()
    this._tick(engine)
  }

  /** Measures the next frame from now: the time since the last one is not played. */
  skipGap() {
    this._previousTime = new Date()
  }

  stop() {
    window.cancelAnimationFrame(this._id)
    this._id = null
  }

  _tick(engine) {
    const currentTime = new Date()
    this._id = window.requestAnimationFrame(() => this._tick(engine))
    const dt = currentTime - this._previousTime

    engine.update(cappedDt(dt, this._msPerUpdate))

    this._previousTime = currentTime
  }
}
