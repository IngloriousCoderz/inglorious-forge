import { expect, test } from "vitest"

import { scratch } from "./scratch.js"

test("it should hand back the same array for the same name and length", () => {
  const first = scratch("test-same", 4)
  first[0] = 7

  const again = scratch("test-same", 4)

  expect(again).toBe(first)
  expect(again[0]).toBe(7)
})

test("it should make a new array for another name, length or type", () => {
  const array = scratch("test-other", 4)

  expect(scratch("test-another", 4)).not.toBe(array)
  expect(scratch("test-other", 5)).not.toBe(array)
  expect(scratch("test-other", 4, Int32Array)).toBeInstanceOf(Int32Array)
})

test("it should be a Float64Array unless told otherwise", () => {
  expect(scratch("test-default", 2)).toBeInstanceOf(Float64Array)
})
