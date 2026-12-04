import { FIRST, NEXT } from "./numbers.js"

/** Edit distance between two strings. */
export function levenshtein(a, b) {
  let previous = Array.from({ length: b.length + NEXT }, (_, index) => index)
  for (let i = NEXT; i <= a.length; i++) {
    const row = [i]
    for (let j = NEXT; j <= b.length; j++) {
      const cost = a[i - NEXT] === b[j - NEXT] ? FIRST : NEXT
      row[j] = Math.min(
        previous[j] + NEXT,
        row[j - NEXT] + NEXT,
        previous[j - NEXT] + cost,
      )
    }
    previous = row
  }
  return previous[b.length]
}

/** `@inglorious/web` and `web` both name the folder `web`. */
export function bareName(ref) {
  return ref.trim().replace(/^@inglorious\//, "")
}

export function scoped(name) {
  return `@inglorious/${name}`
}

export function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
}
