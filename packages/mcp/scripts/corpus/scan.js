// A tiny lexical scanner: just enough JavaScript to read the export lists of a source file
// without a parser. It knows strings, comments and brackets, and nothing else.
import { FIRST, NEXT, NOT_FOUND, TOP_LEVEL } from "../../src/numbers.js"

const COMMENT_MARK = 2
const OPENERS = new Set(["{", "[", "("])
const CLOSERS = new Set(["}", "]", ")"])
const QUOTES = new Set(['"', "'", "`"])

/** Index of the bracket closing the opener at `text[from]`; NOT_FOUND when unbalanced. */
export function matchClose(text, from) {
  let depth = TOP_LEVEL
  for (let at = from; at < text.length; at++) {
    const char = text[at]
    if (QUOTES.has(char)) {
      at = skipString(text, at)
      continue
    }
    if (OPENERS.has(char)) depth++
    else if (CLOSERS.has(char)) {
      depth--
      if (depth === TOP_LEVEL) return at
    }
  }
  return NOT_FOUND
}

/** The names a destructuring pattern (or a plain identifier) binds; false when it cannot be resolved. */
export function patternNames(pattern, out) {
  const text = pattern.trim()
  if (/^[\w$]+$/.test(text)) {
    out.push(text)
    return true
  }
  const open = text[FIRST]
  if (open !== "{" && open !== "[") return false
  const close = matchClose(text, FIRST)
  if (close === NOT_FOUND) return false
  for (const part of splitTop(text.slice(NEXT, close))) {
    if (!elementNames(part, open, out)) return false
  }
  return true
}

/** Scans a variable initializer to the end of its statement, collecting extra declarator names. */
export function scanDeclarators(text, from, out) {
  let depth = TOP_LEVEL
  let ok = true
  let at = from
  for (; at < text.length; at++) {
    const char = text[at]
    if (QUOTES.has(char)) {
      at = skipString(text, at)
      continue
    }
    if (OPENERS.has(char)) depth++
    else if (CLOSERS.has(char)) {
      if (depth === TOP_LEVEL) break
      depth--
    } else if (depth === TOP_LEVEL && char === ";") break
    else if (depth === TOP_LEVEL && char === ",")
      ok = addDeclarator(text, at + NEXT, out) && ok
    else if (
      depth === TOP_LEVEL &&
      char === "\n" &&
      endsStatement(text, from, at)
    )
      break
  }
  return { end: at, ok }
}

export function splitTop(text) {
  const parts = []
  let depth = TOP_LEVEL
  let start = FIRST
  for (let at = 0; at < text.length; at++) {
    const char = text[at]
    if (QUOTES.has(char)) {
      at = skipString(text, at)
      continue
    }
    if (OPENERS.has(char)) depth++
    else if (CLOSERS.has(char)) depth--
    else if (char === "," && depth === TOP_LEVEL) {
      parts.push(text.slice(start, at))
      start = at + NEXT
    }
  }
  parts.push(text.slice(start))
  return parts
}

/** Replaces every comment with a space and leaves string contents alone. */
export function stripComments(text) {
  let out = ""
  for (let at = 0; at < text.length;) {
    const char = text[at]
    const next = text[at + NEXT]
    if (char === "/" && next === "/") {
      while (at < text.length && text[at] !== "\n") at++
    } else if (char === "/" && next === "*") {
      const end = text.indexOf("*/", at + COMMENT_MARK)
      at = end === NOT_FOUND ? text.length : end + COMMENT_MARK
      out += " "
    } else if (QUOTES.has(char)) {
      const end = skipString(text, at)
      out += text.slice(at, end + NEXT)
      at = end + NEXT
    } else {
      out += char
      at++
    }
  }
  return out
}

function addDeclarator(text, from, out) {
  const rest = text.slice(from)
  const plain = /^\s*(?<name>[\w$]+)\s*(?:=|:|,|;|$|\n)/.exec(rest)
  if (plain) {
    out.push(plain.groups.name)
    return true
  }
  const padding = /^\s*/.exec(rest)[FIRST].length
  if (!/^[{[]/.test(rest.slice(padding))) return true
  const start = from + padding
  const end = matchClose(text, start)
  return end !== NOT_FOUND && patternNames(text.slice(start, end + NEXT), out)
}

function elementNames(part, open, out) {
  let element = part
    .trim()
    .replace(/^\.\.\./, "")
    .trim()
  if (!element) return true
  if (open === "{") {
    const renamed =
      /^(?:[\w$]+|"[^"]*"|'[^']*')\s*:\s*(?<target>[\s\S]*)$/.exec(element)
    if (renamed) element = renamed.groups.target.trim()
    else if (element[FIRST] === "[") return false
  }
  if (OPENERS.has(element[FIRST])) {
    const close = matchClose(element, FIRST)
    return (
      close !== NOT_FOUND &&
      patternNames(element.slice(FIRST, close + NEXT), out)
    )
  }
  const identifier = /^[\w$]+/.exec(element)
  if (!identifier) return false
  out.push(identifier[FIRST])
  return true
}

function endsStatement(text, from, at) {
  const before = text.slice(from, at).trimEnd().slice(-NEXT)
  const after = /^\s*(?<char>\S)/.exec(text.slice(at + NEXT))?.groups.char ?? ""
  return !/[=,+\-*/&|?:<>(]/.test(before) && !/[.?:+\-*/&|<>=,]/.test(after)
}

/** Index of the closing quote of the string starting at `from`. */
function skipString(text, from) {
  const quote = text[from]
  let at = from + NEXT
  while (at < text.length && text[at] !== quote) {
    if (text[at] === "\\") at++
    at++
  }
  return at
}

/** The text with every comment turned into spaces (newlines stay), so indexes still line up. */
export function blankComments(text) {
  let out = ""
  for (let at = 0; at < text.length;) {
    const char = text[at]
    const next = text[at + NEXT]
    if (QUOTES.has(char)) {
      const end = skipString(text, at)
      out += text.slice(at, end + NEXT)
      at = end + NEXT
    } else if (char === "/" && (next === "/" || next === "*")) {
      const end = next === "/" ? lineEnd(text, at) : blockEnd(text, at)
      out += text.slice(at, end).replace(/[^\n]/g, " ")
      at = end
    } else {
      out += char
      at++
    }
  }
  return out
}

/**
 * Matches of the global `pattern` that sit directly inside the brackets opening at `text[open]`:
 * not in a nested block, call or string. Run it on comment-free text.
 */
export function directMatches(text, open, pattern) {
  const close = matchClose(text, open)
  if (close === NOT_FOUND) return []
  const matches = []
  let depth = TOP_LEVEL
  let at = open + NEXT
  for (const match of text.slice(at, close).matchAll(pattern)) {
    const target = open + NEXT + match.index
    for (; at < target; at++) {
      const char = text[at]
      if (QUOTES.has(char)) at = skipString(text, at)
      else if (OPENERS.has(char)) depth++
      else if (CLOSERS.has(char)) depth--
    }
    if (at <= target && depth === TOP_LEVEL)
      matches.push({ ...match, index: target })
  }
  return matches
}

function lineEnd(text, from) {
  const end = text.indexOf("\n", from)
  return end === NOT_FOUND ? text.length : end
}

function blockEnd(text, from) {
  const end = text.indexOf("*/", from + COMMENT_MARK)
  return end === NOT_FOUND ? text.length : end + COMMENT_MARK
}
