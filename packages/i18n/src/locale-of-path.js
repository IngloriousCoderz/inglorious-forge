/** The locale a catalogue file is named after: `it` for `./locales/it.json`. */
export function localeOfPath(path) {
  return path
    .split("/")
    .pop()
    .replace(/\.[^.]+$/, "")
}
