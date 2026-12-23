import { describe, expect, it, vi } from "vitest"

import { sessionUser } from "./index.js"

const USER = { id: "u1", email: "ada@example.com" }

function clientWith(result) {
  return {
    auth: {
      getSession: vi.fn(async () => result),
      getUser: vi.fn(),
    },
  }
}

describe("sessionUser", () => {
  it("reads the user from the session, without asking the Auth server", async () => {
    const client = clientWith({
      data: { session: { user: USER } },
      error: null,
    })

    expect(await sessionUser(client)).toBe(USER)
    expect(client.auth.getUser).not.toHaveBeenCalled()
  })

  it("is null when no one is signed in", async () => {
    expect(
      await sessionUser(clientWith({ data: { session: null }, error: null })),
    ).toBeNull()
  })

  it("throws when the session can't be read", async () => {
    const error = new Error("Failed to fetch")
    await expect(
      sessionUser(clientWith({ data: { session: null }, error })),
    ).rejects.toBe(error)
  })
})
