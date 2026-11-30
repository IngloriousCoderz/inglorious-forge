import { expect, test } from "vitest"

import { renderText, text, wrapLines } from "./text.js"

test("it should say what it was given", () => {
  const entity = {}

  text({ value: "BREAKOUT" }).create(entity)

  expect(entity.value).toBe("BREAKOUT")
})

test("it should default the parts a caller leaves out", () => {
  const entity = {}

  text({ value: "Score:" }).create(entity)

  expect(entity.size).toBe(16)
  expect(entity.color).toBe("black")
  expect(entity.font).toBe("sans-serif")
  expect(entity.textAlign).toBe("left")
  expect(entity.baseline).toBe("top")
})

test("it should take every part it is given", () => {
  const entity = {}

  text({
    baseline: "middle",
    color: "white",
    font: "'Breakout'",
    size: 32,
    textAlign: "center",
    value: "Level 3",
  }).create(entity)

  expect(entity).toEqual({
    baseline: "middle",
    color: "white",
    font: "'Breakout'",
    size: 32,
    textAlign: "center",
    value: "Level 3",
  })
})

test("it should render one line per newline", () => {
  const drawn = []
  const ctx = {
    font: "",
    fillStyle: "",
    textAlign: "",
    textBaseline: "",
    fillText: (...args) => drawn.push(args),
    save() {},
    restore() {},
  }

  renderText({ value: "one\ntwo", size: 10 }, ctx)

  expect(drawn).toEqual([
    ["one", 0, 0],
    ["two", 0, 10],
  ])
})

/** A context whose letters are half as wide as the font is tall. */
function measuringContext() {
  const calls = []
  const ctx = {
    font: "16px sans-serif",
    save() {},
    restore() {},
    measureText(value) {
      return {
        width:
          value.length * Number.parseInt(/(\d+)px/.exec(ctx.font)[1]) * 0.5,
      }
    },
    fillText(value, x, y) {
      calls.push([value, y, ctx.font])
    },
  }
  return { calls, ctx }
}

test("it should wrap lines longer than its maximum width at spaces", () => {
  const { calls, ctx } = measuringContext()

  // 10px letters at size 20: "aaa bbb" is 70 wide
  renderText({ value: "aaa bbb ccc\n\nddd", size: 20, maxWidth: 75 }, ctx)

  expect(calls.map(([value, y]) => [value, y])).toEqual([
    ["aaa bbb", 0],
    ["ccc", 20],
    ["", 40],
    ["ddd", 60],
  ])
})

test("it should shrink to fit its maximum width instead, when asked to", () => {
  const { calls, ctx } = measuringContext()

  renderText({ value: "aaaaaaaaaa", size: 20, maxWidth: 50, fit: true }, ctx)

  expect(calls).toEqual([["aaaaaaaaaa", 0, "10px sans-serif"]])
})

test("it should not shrink below its smallest size", () => {
  const { calls, ctx } = measuringContext()

  renderText(
    {
      value: "aaaaaaaaaa",
      size: 20,
      maxWidth: 50,
      fit: true,
      minSize: 16,
      weight: "bold",
    },
    ctx,
  )

  expect(calls[0][2]).toBe("bold 16px sans-serif")
})

test("a word wider than the line stays whole", () => {
  const { ctx } = measuringContext()

  expect(wrapLines(ctx, "a extraordinarily b", 40)).toEqual([
    "a",
    "extraordinarily",
    "b",
  ])
})
