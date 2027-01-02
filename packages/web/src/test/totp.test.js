import { describe, expect, it } from "vitest"

import { totpCode } from "./index.js"

// The secret and times of RFC 6238, whose codes have two more digits.
const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"

describe("totpCode", () => {
  it.each([
    [59, "287082"],
    [1111111109, "081804"],
    [20000000000, "353130"],
  ])("gives the RFC's code at %i seconds", async (seconds, code) => {
    expect(await totpCode(SECRET, seconds * 1000)).toBe(code)
  })

  it("takes a secret as people copy it", async () => {
    expect(
      await totpCode("gezd gnbv gy3t qojq gezd gnbv gy3t qojq", 59_000),
    ).toBe("287082")
  })
})
