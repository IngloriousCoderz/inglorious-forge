/** Hands `value` to the browser as a JSON file to download; false without a browser. */
export function saveJSON(name: string, value: unknown): boolean

/** Calls `onValue` with what is in a JSON file dropped on `target` (the window by default); returns a function that stops listening. */
export function onDroppedJSON(
  onValue: (value: unknown, file: File) => void,
  options?: {
    target?: EventTarget
    onError?: (file: File, error: unknown) => void
  },
): () => void
