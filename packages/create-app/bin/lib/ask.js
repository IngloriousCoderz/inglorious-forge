import prompts from "prompts"

const FIRST = 0

/**
 * `prompts`, except that without a terminal (an agent, a pipe, CI) every
 * question takes its default instead of waiting for an answer that never
 * comes. Flags answer whatever the defaults don't cover.
 *
 * @param {import("prompts").PromptObject | import("prompts").PromptObject[]} questions
 * @param {import("prompts").Options} [options]
 */
export async function prompt(questions, options) {
  if (isInteractive()) return prompts(questions, options)

  const answers = {}
  let previous
  for (const question of [questions].flat()) {
    const type =
      typeof question.type === "function"
        ? question.type(previous, answers)
        : question.type
    if (!type) continue

    warnOnce()
    previous = defaultOf({ ...question, type })
    answers[question.name] = previous
  }
  return answers
}

export function isInteractive({
  stdin = process.stdin,
  env = process.env,
} = {}) {
  return Boolean(stdin.isTTY) && !env.CI
}

export function defaultOf({ type, initial, choices = [] }) {
  switch (type) {
    case "select":
      return choices[initial ?? FIRST]?.value
    case "multiselect":
      return choices
        .filter((choice) => choice.selected)
        .map(({ value }) => value)
    case "confirm":
    case "toggle":
      return initial ?? false
    default:
      return initial
  }
}

let warned = false

function warnOnce() {
  if (warned) return
  warned = true
  console.warn(
    "No terminal attached: using the defaults for questions no flag answers.",
  )
}
