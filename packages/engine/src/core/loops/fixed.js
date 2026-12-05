import { cappedDt } from "./max-dt.js"

const NO_WAIT = 0

export class FixedLoop {
  _shouldStop = false

  async start(engine, msPerUpdate) {
    this._previousTime = Date.now()

    while (!this._shouldStop) {
      const currentTime = Date.now()
      const dt = currentTime - this._previousTime

      engine.update(cappedDt(dt, msPerUpdate))

      this._previousTime = currentTime

      await sleep(Math.max(NO_WAIT, msPerUpdate - (Date.now() - currentTime)))
    }
  }

  /** Measures the next frame from now: the time since the last one is not played. */
  skipGap() {
    this._previousTime = Date.now()
  }

  stop() {
    this._shouldStop = true
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
