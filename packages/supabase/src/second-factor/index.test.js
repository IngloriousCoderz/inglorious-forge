import { describe, expect, it, vi } from "vitest"

import { supabaseSecondFactor } from "./index.js"

const ok = (data = {}) => vi.fn(async () => ({ data, error: null }))

function clientWith(factors) {
  return {
    auth: {
      mfa: {
        listFactors: ok({ all: factors }),
        unenroll: ok(),
        enroll: ok({
          id: "new",
          totp: { qr_code: "data:,", secret: "ABC", uri: "otpauth:" },
        }),
        challengeAndVerify: ok(),
      },
    },
  }
}

describe("supabaseSecondFactor", () => {
  it("finds the authenticator app already set up", async () => {
    const client = clientWith([
      { id: "phone", factor_type: "phone", status: "verified" },
      { id: "app", factor_type: "totp", status: "verified" },
    ])

    expect(await supabaseSecondFactor(client).loadFactor()).toEqual({
      id: "app",
    })
    expect(client.auth.mfa.enroll).not.toHaveBeenCalled()
  })

  it("starts over a set-up left halfway", async () => {
    const client = clientWith([
      { id: "half", factor_type: "totp", status: "unverified" },
    ])

    const factor = await supabaseSecondFactor(client, {
      issuer: "Example",
    }).loadFactor()

    expect(client.auth.mfa.unenroll).toHaveBeenCalledWith({ factorId: "half" })
    expect(client.auth.mfa.enroll).toHaveBeenCalledWith({
      factorType: "totp",
      issuer: "Example",
    })
    expect(factor).toEqual({
      id: "new",
      qrCode: "data:,",
      secret: "ABC",
      uri: "otpauth:",
    })
  })

  it("verifies a code, and names what went wrong", async () => {
    const client = clientWith([])
    const adapter = supabaseSecondFactor(client)

    await adapter.verifyFactor("app", "123456")
    expect(client.auth.mfa.challengeAndVerify).toHaveBeenCalledWith({
      factorId: "app",
      code: "123456",
    })

    const error = { code: "mfa_verification_failed" }
    client.auth.mfa.challengeAndVerify.mockResolvedValue({ data: null, error })
    await expect(adapter.verifyFactor("app", "000000")).rejects.toBe(error)
    expect(adapter.errorCode(error)).toBe("invalidCode")
  })
})
