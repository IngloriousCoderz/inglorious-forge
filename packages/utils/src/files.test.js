import { afterEach, expect, test, vi } from "vitest"

import { onDroppedJSON, saveJSON } from "./files.js"

afterEach(() => {
  vi.unstubAllGlobals()
})

test("it should do nothing without a browser", () => {
  expect(saveJSON("save.json", { a: 1 })).toBe(false)
  expect(onDroppedJSON(() => {})).toBeTypeOf("function")
})

test("it should hand a JSON file to the browser to download", async () => {
  const link = { click: vi.fn() }
  vi.stubGlobal("document", { createElement: () => link })
  const createObjectURL = vi.spyOn(URL, "createObjectURL")
  createObjectURL.mockReturnValue("blob:save")
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

  expect(saveJSON("save.json", { a: 1 })).toBe(true)

  expect(link).toMatchObject({ href: "blob:save", download: "save.json" })
  expect(link.click).toHaveBeenCalled()
  const [blob] = createObjectURL.mock.lastCall
  expect(JSON.parse(await blob.text())).toEqual({ a: 1 })
})

test("it should read a dropped JSON file, and tell one that is not", async () => {
  const target = new EventTarget()
  const values = []
  const errors = []
  const stop = onDroppedJSON((value) => values.push(value), {
    target,
    onError: (file) => errors.push(file.name),
  })

  await drop(target, new File(['{"a":1}'], "save.json"))
  await drop(target, new File(["nope"], "notes.txt"))
  stop()
  await drop(target, new File(['{"b":2}'], "late.json"))

  expect(values).toEqual([{ a: 1 }])
  expect(errors).toEqual(["notes.txt"])
})

async function drop(target, file) {
  const event = new Event("drop", { cancelable: true })
  event.dataTransfer = { files: [file] }
  target.dispatchEvent(event)
  await new Promise((resolve) => setTimeout(resolve))
}
