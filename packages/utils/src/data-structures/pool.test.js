import { expect, test } from "vitest"

import { addTo, createPool, removeFrom } from "./pool.js"

function createShips(capacity = 3) {
  return createPool(capacity, {
    x: Float64Array,
    cargo: { type: Uint8Array, stride: 2 },
    target: { type: Int32Array, fill: -1 },
  })
}

test("it should make one typed array per property, with room for every thing", () => {
  const ships = createShips()

  expect(ships.count).toBe(0)
  expect(ships.capacity).toBe(3)
  expect(ships.x).toBeInstanceOf(Float64Array)
  expect(ships.x).toHaveLength(3)
  expect(ships.cargo).toHaveLength(6)
  expect([...ships.target]).toEqual([-1, -1, -1])
  expect(ships.layout).toEqual({
    x: { stride: 1, fill: 0 },
    cargo: { stride: 2, fill: 0 },
    target: { stride: 1, fill: -1 },
  })
})

test("it should refuse a property the pool needs for itself", () => {
  expect(() => createPool(1, { count: Uint8Array })).toThrow(/reserved/)
})

test("it should add things at the end, until it is full", () => {
  const ships = createShips(2)

  expect(addTo(ships)).toBe(0)
  expect(addTo(ships)).toBe(1)
  expect(addTo(ships)).toBe(-1)
  expect(ships.count).toBe(2)
})

test("it should reset every slot of an added thing", () => {
  const ships = createShips()
  const ship = addTo(ships)
  ships.x[ship] = 5
  ships.cargo[ship * 2 + 1] = 7
  ships.target[ship] = 2
  removeFrom(ships, ship)

  const again = addTo(ships)

  expect(again).toBe(ship)
  expect(ships.x[again]).toBe(0)
  expect([...ships.cargo.subarray(0, 2)]).toEqual([0, 0])
  expect(ships.target[again]).toBe(-1)
})

test("it should move the last thing into the place of a removed one", () => {
  const ships = createShips()
  for (let ship = 0; ship < 3; ship++) {
    addTo(ships)
    ships.x[ship] = ship * 10
    ships.cargo[ship * 2] = ship
    ships.cargo[ship * 2 + 1] = ship + 100
  }

  const moved = removeFrom(ships, 0)

  expect(moved).toBe(2)
  expect(ships.count).toBe(2)
  expect([...ships.x.subarray(0, 2)]).toEqual([20, 10])
  expect([...ships.cargo.subarray(0, 4)]).toEqual([2, 102, 1, 101])
})

test("it should move nothing when the last thing is removed", () => {
  const ships = createShips()
  addTo(ships)
  addTo(ships)
  ships.x[0] = 1
  ships.x[1] = 2

  expect(removeFrom(ships, 1)).toBe(1)
  expect(ships.count).toBe(1)
  expect(ships.x[0]).toBe(1)
})

test("it should survive a structured clone", () => {
  const ships = createShips()
  addTo(ships)
  ships.x[0] = 3

  const copy = structuredClone(ships)
  addTo(copy)

  expect(copy.x[0]).toBe(3)
  expect(copy.count).toBe(2)
  expect(ships.count).toBe(1)
})
