export function game() {
  return {
    pause(entity) {
      entity.paused = true
    },

    resume(entity) {
      entity.paused = false
    },

    // one key or button for both: pauses a running world, resumes a paused one
    pauseToggle(entity, payload, api) {
      api.notify(entity.paused ? "resume" : "pause")
    },

    quit(entity) {
      entity.quit = true
    },

    keyboardKeyUp(entity, code) {
      switch (code) {
        case "KeyC":
          entity.debug = !entity.debug
          break

        case "KeyD":
          entity.devMode = !entity.devMode
          break
      }
    },
  }
}
