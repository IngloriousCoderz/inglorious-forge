import { describe, expect, test } from "vitest"

import {
  bar,
  cellAt,
  clearTextGrid,
  createTextGrid,
  fillCells,
  putBox,
  putChar,
  putText,
  textGridLines,
} from "./text-grid.js"

describe("createTextGrid", () => {
  test("it should start blank, in its colour, without backgrounds", () => {
    const grid = createTextGrid(3, 2, "gray")

    expect(textGridLines(grid)).toStrictEqual(["   ", "   "])
    expect(cellAt(grid, 1, 1)).toStrictEqual({
      char: " ",
      color: "gray",
      background: null,
    })
  })

  test("it should survive structuredClone, as entities do", () => {
    const grid = createTextGrid(4, 1)
    putText(grid, 0, 0, "ok", { color: "lime", background: "black" })

    const copy = structuredClone(grid)
    putText(copy, 2, 0, "!!")

    expect(textGridLines(copy)).toStrictEqual(["ok!!"])
    expect(cellAt(copy, 0, 0).background).toBe("black")
  })
})

describe("putChar", () => {
  test("it should round positions to the nearest cell", () => {
    const grid = createTextGrid(5, 3)
    putChar(grid, 2.6, 1.4, "@", { color: "lime", background: "black" })

    expect(cellAt(grid, 3, 1)).toStrictEqual({
      char: "@",
      color: "lime",
      background: "black",
    })
  })

  test("it should ignore cells outside the grid", () => {
    const grid = createTextGrid(3, 2)
    for (const [column, row] of [
      [-1, 0],
      [0, -1],
      [3, 0],
      [0, 2],
      [-0.6, 0],
    ]) {
      putChar(grid, column, row, "X")
    }

    expect(textGridLines(grid)).toStrictEqual(["   ", "   "])
    expect(cellAt(grid, 9, 9).char).toBe(" ")
  })

  test("it should keep the background unless the style has one", () => {
    const grid = createTextGrid(3, 1, "white")
    fillCells(grid, 0, 0, 3, 1, { background: "navy" })
    putChar(grid, 0, 0, "a")
    putChar(grid, 1, 0, "b", { color: "red", background: null })

    expect(cellAt(grid, 0, 0)).toStrictEqual({
      char: "a",
      color: "white",
      background: "navy",
    })
    expect(cellAt(grid, 1, 0).background).toBe(null)
    expect(cellAt(grid, 2, 0).background).toBe("navy")
  })
})

describe("putText", () => {
  test("it should put one code point per cell", () => {
    const grid = createTextGrid(5, 1)
    putText(grid, 0, 0, "🚀◉ A")

    expect(textGridLines(grid)).toStrictEqual(["🚀◉ A "])
  })

  test("it should cut text where it leaves the grid", () => {
    const grid = createTextGrid(4, 1)
    putText(grid, -2, 0, "abcdefgh")

    expect(textGridLines(grid)).toStrictEqual(["cdef"])
  })

  test("it should centre text on a column", () => {
    const odd = createTextGrid(7, 1)
    putText(odd, odd.columns / 2, 0, "abc", { align: "center" })
    expect(textGridLines(odd)).toStrictEqual(["  abc  "])

    const even = createTextGrid(8, 1)
    putText(even, even.columns / 2, 0, "abc", { align: "center" })
    expect(textGridLines(even)).toStrictEqual(["   abc  "])

    const under = createTextGrid(9, 1)
    putText(under, 4, 0, "abc", { align: "center" })
    expect(cellAt(under, 4, 0).char).toBe("b")
  })

  test("it should end right-aligned text just before its column", () => {
    const grid = createTextGrid(6, 1)
    putText(grid, grid.columns, 0, "abc", { align: "right" })

    expect(textGridLines(grid)).toStrictEqual(["   abc"])
  })

  test("it should throw on an unknown align", () => {
    const grid = createTextGrid(6, 1)

    expect(() => putText(grid, 0, 0, "abc", { align: "middle" })).toThrow(
      'Unknown text align "middle"',
    )
  })
})

describe("fillCells", () => {
  test("it should fill a rectangle, with spaces unless told otherwise", () => {
    const grid = createTextGrid(4, 3)
    fillCells(grid, 1, 1, 2, 2, { background: "navy" })
    fillCells(grid, 0, 0, 2, 1, { color: "gray" }, "░")

    expect(textGridLines(grid)).toStrictEqual(["░░  ", "    ", "    "])
    expect(cellAt(grid, 2, 2).background).toBe("navy")
    expect(cellAt(grid, 3, 2).background).toBe(null)
  })
})

describe("putBox", () => {
  test("it should draw a border and leave the inside alone", () => {
    const grid = createTextGrid(6, 4)
    putText(grid, 2, 1, "hi")
    putBox(grid, 0, 0, 6, 4)

    expect(textGridLines(grid)).toStrictEqual([
      "┌────┐",
      "│ hi │",
      "│    │",
      "└────┘",
    ])
  })

  test("it should draw each border style", () => {
    const grid = createTextGrid(12, 2)
    putBox(grid, 0, 0, 3, 2, { border: "double" })
    putBox(grid, 3, 0, 3, 2, { border: "heavy" })
    putBox(grid, 6, 0, 3, 2, { border: "round" })
    putBox(grid, 9, 0, 3, 2, { border: "++++-|" })

    expect(textGridLines(grid)).toStrictEqual(["╔═╗┏━┓╭─╮+-+", "╚═╝┗━┛╰─╯+-+"])
  })

  test("it should throw on an unknown border", () => {
    const grid = createTextGrid(3, 3)

    expect(() => putBox(grid, 0, 0, 3, 3, { border: "dots" })).toThrow(
      'Unknown box border "dots"',
    )
  })
})

describe("bar", () => {
  test("it should fill the share of its width, in whole characters", () => {
    expect(bar(10, 0.66)).toBe("███████░░░")
    expect(bar(4, 0.5, "=", "-")).toBe("==--")
  })

  test("it should clamp the fraction", () => {
    expect(bar(3, -1)).toBe("░░░")
    expect(bar(3, 2)).toBe("███")
  })
})

describe("clearTextGrid", () => {
  test("it should blank every cell", () => {
    const grid = createTextGrid(2, 1, "gray")
    putText(grid, 0, 0, "ab", { color: "red", background: "navy" })
    clearTextGrid(grid)

    expect(cellAt(grid, 0, 0)).toStrictEqual({
      char: " ",
      color: "gray",
      background: null,
    })
  })
})
