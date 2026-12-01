// Files the player saves and drops: a game's way in and out of the computer it runs
// on, for a recording, a save game, a level. Browser only: elsewhere they do nothing.

const JSON_TYPE = "application/json"
const FIRST_FILE = 0 // of several dropped at once, only the first is read

/**
 * Hands `value` to the browser as a JSON file to download, named `name`.
 *
 * @param {string} name - The file's name, with its extension.
 * @param {*} value - What to save, as JSON.
 * @returns {boolean} Whether there was a browser to hand it to.
 */
export function saveJSON(name, value) {
  const document = globalThis.document
  if (!document) return false

  const blob = new Blob([JSON.stringify(value)], { type: JSON_TYPE })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  // once the download has its own hold on the file
  setTimeout(() => URL.revokeObjectURL(url))
  return true
}

/**
 * Calls `onValue` with what is in a JSON file dropped on `target` (the whole window
 * by default), and `onError` with the file and the error when it cannot be read or
 * parsed. Dragging a file over the target no longer makes the browser open it.
 *
 * @param {(value: *, file: File) => void} onValue - What to do with the file's contents.
 * @param {Object} [options]
 * @param {EventTarget} [options.target] - Where files are dropped. The window by default.
 * @param {(file: File, error: Error) => void} [options.onError] - What to do with a file that is not JSON.
 * @returns {() => void} Stops listening.
 */
export function onDroppedJSON(onValue, { target, onError } = {}) {
  const on = target ?? globalThis.window
  if (!on) return () => {}

  const allow = (event) => event.preventDefault()
  const drop = async (event) => {
    event.preventDefault()
    const file = event.dataTransfer?.files?.[FIRST_FILE]
    if (!file) return
    try {
      onValue(JSON.parse(await file.text()), file)
    } catch (error) {
      onError?.(file, error)
    }
  }

  on.addEventListener("dragover", allow)
  on.addEventListener("drop", drop)
  return () => {
    on.removeEventListener("dragover", allow)
    on.removeEventListener("drop", drop)
  }
}
