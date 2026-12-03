import { ref } from "lit-html/directives/ref.js"

import { applyElementProps } from "./apply-element-props.js"

const ATTRIBUTE_NAME = /^[a-z][a-z0-9]*(?:[-:][a-z0-9]+)*$/
const TAG_ATTRIBUTE = /\s[.?@]?([^\s"'<>/=]+)/g
const TAG_START = "<"
const TAG_END = ">"
const NOT_FOUND = -1
const NEXT = 1
const FIRST = 0

const templatesByStrings = new WeakMap()

/**
 * Spreads props on the element it is written in, in any `html`, `svg` or
 * `staticHtml` template from `@inglorious/web`:
 * `html`<a class="link" ${spread(rest)}>`.
 *
 * A lowercase name with a string, number or boolean value becomes an
 * attribute, so it is in the markup a server renders too: `true` writes it
 * empty, `false` leaves it off. Every prop is also applied in the browser,
 * which sets properties (`tabIndex`, `value`), style objects and the names
 * that aren't attributes. `null` and `undefined` remove a prop, and `class`
 * and `className` are skipped. A name the tag already writes is applied in
 * the browser only, after the template, so the props win.
 * @param {Record<string, unknown>} props
 * @returns {Spread}
 */
export function spread(props) {
  return new Spread(props)
}

class Spread {
  constructor(props) {
    this.props = props
  }
}

/**
 * Wraps a lit-html template tag so it expands `spread()` in an element's
 * opening tag. Templates without a spread are passed through as they are.
 * @template {Function} T
 * @param {T} tag
 * @returns {T}
 */
export function withSpread(tag) {
  return (strings, ...values) => {
    if (!values.some((value) => value instanceof Spread)) {
      return tag(strings, ...values)
    }

    const plans = values.map((value, index) =>
      value instanceof Spread ? planSpread(strings, index, value.props) : null,
    )
    const spreadStrings = getStrings(strings, plans)
    const spreadValues = values.flatMap((value, index) => {
      const plan = plans[index]
      if (!plan) return [value]

      return [
        ...plan.names.map(({ name }) => value.props[name]),
        ref((element) => applyElementProps(element, value.props)),
      ]
    })

    return tag(spreadStrings, ...spreadValues)
  }
}

function planSpread(strings, index, props) {
  const taken = getTakenNames(strings, index)
  const names = Object.entries(props)
    .filter(
      ([name, value]) =>
        ATTRIBUTE_NAME.test(name) && !taken.has(name) && isAttribute(value),
    )
    .map(([name, value]) => ({
      name,
      binding: typeof value === "boolean" ? `?${name}` : name,
    }))

  return { names }
}

function isAttribute(value) {
  return ["string", "number", "boolean"].includes(typeof value)
}

/**
 * The names already written in the tag the spread is bound to, so a spread
 * prop doesn't bind the same attribute twice.
 */
function getTakenNames(strings, index) {
  let before = ""
  for (let i = index; i >= FIRST; i--) {
    const start = strings[i].lastIndexOf(TAG_START)
    if (start === NOT_FOUND) {
      before = strings[i] + before
      continue
    }
    before = strings[i].slice(start + NEXT) + before
    break
  }

  let after = ""
  for (let i = index + NEXT; i < strings.length; i++) {
    const end = strings[i].indexOf(TAG_END)
    if (end === NOT_FOUND) {
      after += strings[i]
      continue
    }
    after += strings[i].slice(FIRST, end)
    break
  }

  const names = [...`${before} ${after}`.matchAll(TAG_ATTRIBUTE)]
  return new Set(names.map(([, name]) => name.toLowerCase()))
}

/**
 * The template strings with the spread names written in. The same names give
 * back the same strings, which is how lit knows it's the same template.
 */
function getStrings(strings, plans) {
  const key = plans
    .map((plan) => plan?.names.map(({ binding }) => binding).join(" ") ?? "")
    .join("|")

  let byKey = templatesByStrings.get(strings)
  if (!byKey) {
    byKey = new Map()
    templatesByStrings.set(strings, byKey)
  }

  let spreadStrings = byKey.get(key)
  if (!spreadStrings) {
    spreadStrings = buildStrings(strings, plans)
    byKey.set(key, spreadStrings)
  }
  return spreadStrings
}

function buildStrings(strings, plans) {
  const built = [strings[FIRST]]

  plans.forEach((plan, index) => {
    const next = strings[index + NEXT]
    if (!plan) {
      built.push(next)
      return
    }

    plan.names.forEach(({ binding }) => {
      built[built.length - NEXT] += ` ${binding}=`
      built.push("")
    })
    built[built.length - NEXT] += " "
    built.push(next)
  })

  return Object.assign(built, { raw: [...built] })
}
