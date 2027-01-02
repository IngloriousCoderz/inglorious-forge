import { createStore } from "@inglorious/store"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { createSecondFactor } from "./index.js"

const SET_UP = { id: "f1", qrCode: "data:,", secret: "ABC", uri: "otpauth:" }

let adapter, verified

beforeEach(() => {
  verified = vi.fn()
  adapter = {
    loadFactor: vi.fn(async () => SET_UP),
    verifyFactor: vi.fn(async () => {}),
    errorCode: (error) => error.code,
  }
})

async function load() {
  const store = createStore({
    types: { SecondFactor: [createSecondFactor({ adapter }), { verified }] },
    entities: { secondFactor: { type: "SecondFactor" } },
  })
  await send(store, "load")
  return store
}

async function send(store, event, payload) {
  store.notify(`#secondFactor:${event}`, payload)
  await new Promise((resolve) => setTimeout(resolve))
}

const secondFactor = (store) => store.getEntity("secondFactor")

describe("createSecondFactor", () => {
  it("loads what sets up the authenticator app", async () => {
    const store = await load()

    expect(secondFactor(store)).toMatchObject({
      factor: SET_UP,
      status: "success",
    })
  })

  it("verifies the code, forgets the secret and says so", async () => {
    const store = await load()

    await send(store, "codeSubmit", " 123 456 ")

    expect(adapter.verifyFactor).toHaveBeenCalledWith("f1", "123456")
    expect(secondFactor(store).factor).toBeNull()
    expect(verified).toHaveBeenCalledOnce()
  })

  it("refuses what isn't a code without asking the backend", async () => {
    const store = await load()

    await send(store, "codeSubmit", "12345")

    expect(secondFactor(store).error).toBe("invalidCode")
    expect(adapter.verifyFactor).not.toHaveBeenCalled()
  })

  it("keeps the set-up after a wrong code, to try again", async () => {
    adapter.verifyFactor.mockRejectedValue({ code: "invalidCode" })
    const store = await load()

    await send(store, "codeSubmit", "123456")

    expect(secondFactor(store)).toMatchObject({
      factor: SET_UP,
      error: "invalidCode",
    })
    expect(verified).not.toHaveBeenCalled()
  })
})
