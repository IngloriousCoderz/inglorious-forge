import { render } from "@inglorious/web/test"
import { describe, expect, it, vi } from "vitest"

import { Stat } from "."

describe("stat", () => {
  it("shows a figure and its label", () => {
    const container = document.createElement("div")

    render(Stat.render({ value: 12, label: "Orders" }), container)

    expect(container.querySelector("button")).toBeNull()
    expect(container.querySelector(".iw-stat-value").textContent).toBe("12")
    expect(container.querySelector(".iw-stat-label").textContent).toBe("Orders")
  })

  it("is a button with onClick", () => {
    const onClick = vi.fn()
    const container = document.createElement("div")

    render(Stat.render({ value: 3, label: "Reviews", onClick }), container)
    container.querySelector("button").click()

    expect(onClick).toHaveBeenCalledOnce()
  })
})
