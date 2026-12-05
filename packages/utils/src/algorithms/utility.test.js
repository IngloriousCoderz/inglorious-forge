import { expect, test } from "vitest"

import { chooseByUtility } from "./utility.js"

test("it should choose the option with the highest score", () => {
  expect(chooseByUtility({ wander: 0.25, forage: 0.9, flee: 0.5 })).toBe(
    "forage",
  )
})

test("it should choose the first option on a tie", () => {
  expect(chooseByUtility({ wander: 0.5, flee: 0.5 })).toBe("wander")
})

test("it should choose nothing without options", () => {
  expect(chooseByUtility({})).toBeUndefined()
})
