import { describe, expect, it } from "vitest"

import { formatPagePath } from "./paths"

describe("formatPagePath", () => {
  it("should leave paths as they are by default", () => {
    expect(formatPagePath("/about")).toBe("/about")
    expect(formatPagePath("/about", { trailingSlash: false })).toBe("/about")
  })

  it("should end paths in a slash with trailingSlash", () => {
    expect(formatPagePath("/about", { trailingSlash: true })).toBe("/about/")
    expect(formatPagePath("/it", { trailingSlash: true })).toBe("/it/")
    expect(formatPagePath("/", { trailingSlash: true })).toBe("/")
    expect(formatPagePath("/about/", { trailingSlash: true })).toBe("/about/")
  })
})
