import { expect, test, vi } from "vitest"

import { choose, createRng, random, randomBinomial } from "./rng.js"

test("it should choose a random value from the given arguments", () => {
  const values = ["a", "b", "c"]
  const chosenValue = choose(...values)

  expect(values).toContain(chosenValue)
})

test("it should create a random number in the range [0, 1)", () => {
  const randomNumber = random()

  expect(randomNumber).toBeGreaterThanOrEqual(0)
  expect(randomNumber).toBeLessThan(1)
})

test("it should create a random integer in the range [0, 6]", () => {
  const randomNumber = random(6)

  expect(randomNumber).toBeGreaterThanOrEqual(0)
  expect(randomNumber).toBeLessThanOrEqual(6)
})

test("it should create a random integer in the range [1, 6]", () => {
  const randomNumber = random(1, 6)

  expect(randomNumber).toBeGreaterThanOrEqual(1)
  expect(randomNumber).toBeLessThanOrEqual(6)
})

test("it should create a random even number in the range [2, 6]", () => {
  const randomNumber = random(2, 6, 2)

  expect(randomNumber).toBeGreaterThanOrEqual(1)
  expect(randomNumber).toBeLessThanOrEqual(6)
  expect(randomNumber % 2).toBe(0)
})

test("it should create a random float in the range [1.5, 6.5)", () => {
  const from = 1.5
  const to = 6.5
  const randomNumber = random(from, to)

  expect(randomNumber).toBeGreaterThanOrEqual(from)
  expect(randomNumber).toBeLessThan(to)
})

test("it should create a random number in the range (-1, 1)", () => {
  const randomNumber = randomBinomial()

  expect(randomNumber).toBeGreaterThan(-1)
  expect(randomNumber).toBeLessThan(1)
})

test("it should create a random float when only one bound is a float", () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const randomNumber = random(0.5, 1)

    expect(randomNumber).toBeGreaterThanOrEqual(0.5)
    expect(randomNumber).toBeLessThan(1)
  }
})

test("it should keep integer ranges whole", () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    const randomNumber = random(1, 6)

    expect(Number.isInteger(randomNumber)).toBe(true)
  }
})

test("it should draw the same sequence from the same seed", () => {
  const first = createRng(42)
  const second = createRng(42)

  for (let draw = 0; draw < 100; draw++) {
    expect(first.random()).toBe(second.random())
  }
})

test("it should draw different sequences from different seeds", () => {
  const first = createRng(1)
  const second = createRng(2)

  const draws = Array.from({ length: 10 }, () => first.random())

  expect(draws).not.toEqual(Array.from({ length: 10 }, () => second.random()))
})

test("it should carry on from a saved state", () => {
  const rng = createRng(7)
  rng.random()
  const state = rng.getState()
  const expected = [rng.random(), rng.random(6), rng.random(1.5, 2.5)]

  const resumed = createRng({ state })
  rng.setState(state)

  expect([
    resumed.random(),
    resumed.random(6),
    resumed.random(1.5, 2.5),
  ]).toEqual(expected)
  expect([rng.random(), rng.random(6), rng.random(1.5, 2.5)]).toEqual(expected)
})

test("it should keep a seeded generator's draws in range", () => {
  const rng = createRng(123)

  for (let draw = 0; draw < 10000; draw++) {
    const float = rng.random()
    const die = rng.random(1, 6)
    const binomial = rng.randomBinomial()

    expect(float).toBeGreaterThanOrEqual(0)
    expect(float).toBeLessThan(1)
    expect(die).toBeGreaterThanOrEqual(1)
    expect(die).toBeLessThanOrEqual(6)
    expect(Number.isInteger(die)).toBe(true)
    expect(binomial).toBeGreaterThan(-1)
    expect(binomial).toBeLessThan(1)
    expect(["a", "b", "c"]).toContain(rng.choose("a", "b", "c"))
  }
})

test("it should spread a seeded generator's draws evenly", () => {
  const rng = createRng(2026)
  const counts = [0, 0, 0, 0, 0, 0]
  const DRAWS = 60000

  for (let draw = 0; draw < DRAWS; draw++) counts[rng.random(5)]++

  for (const count of counts) {
    expect(Math.abs(count - DRAWS / 6)).toBeLessThan(DRAWS / 60)
  }
})

test("it should keep its state as plain numbers", () => {
  const state = createRng(5).getState()

  expect(state).toHaveLength(4)
  expect(JSON.parse(JSON.stringify(state))).toEqual(state)
})

test("it should draw from Math.random when it is replaced after import", () => {
  const spy = vi.spyOn(Math, "random").mockReturnValue(0)

  expect(random(1, 6)).toBe(1)
  expect(choose("a", "b", "c")).toBe("a")

  spy.mockRestore()
})
