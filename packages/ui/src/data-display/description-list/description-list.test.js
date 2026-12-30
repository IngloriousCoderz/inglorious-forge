import { render } from "@inglorious/web/test"
import { describe, expect, it } from "vitest"

import { DescriptionList } from "."

describe("description list", () => {
  it("pairs each label with its value, links included", () => {
    const container = document.createElement("div")

    render(
      DescriptionList.render({
        items: [
          { label: "City", value: "Turin" },
          { label: "Phone", value: "" },
          {
            label: "Website",
            value: "example.com",
            href: "https://example.com",
            isExternal: true,
          },
        ],
      }),
      container,
    )

    const labels = [...container.querySelectorAll("dt")].map((term) =>
      term.textContent.trim(),
    )
    const values = [...container.querySelectorAll("dd")].map((value) =>
      value.textContent.trim(),
    )
    expect(labels).toEqual(["City", "Phone", "Website"])
    expect(values).toEqual(["Turin", "—", "example.com"])
    const link = container.querySelector("a")
    expect(link.getAttribute("href")).toBe("https://example.com")
    expect(link.getAttribute("target")).toBe("_blank")
    expect(link.getAttribute("rel")).toBe("noopener")
  })

  it("links nothing while the value is empty", () => {
    const container = document.createElement("div")

    render(
      DescriptionList.render({
        items: [{ label: "Website", value: null, href: "https://a.b" }],
        emptyValue: "Not set",
      }),
      container,
    )

    expect(container.querySelector("a")).toBeNull()
    expect(container.querySelector("dd").textContent.trim()).toBe("Not set")
  })

  it("wraps long values only when asked", () => {
    const container = document.createElement("div")
    const items = [{ label: "Notes", value: "A long text" }]
    const isWrapping = () =>
      container
        .querySelector("dl")
        .classList.contains("iw-description-list-wrapping")

    render(DescriptionList.render({ items }), container)
    expect(isWrapping()).toBe(false)

    render(DescriptionList.render({ items, isWrapping: true }), container)
    expect(isWrapping()).toBe(true)
  })
})
