import { afterEach, describe, expect, it, vi } from "vitest"

import {
  appleClientSecret,
  appleKeyFromEnv,
  bearerToken,
  callerRole,
  clientIp,
  currentUser,
  EmailError,
  env,
  eraseUser,
  handle,
  isLocalStack,
  json,
  revokeAppleTokens,
  saveAppleToken,
  sendEmails,
  upstreamError,
} from "./index.js"

function request(headers = {}, method = "POST") {
  return new Request("https://example.supabase.co/functions/v1/f", {
    method,
    headers,
  })
}

function jwt(payload) {
  const encode = (value) =>
    btoa(JSON.stringify(value))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "")
  return `${encode({ alg: "HS256" })}.${encode(payload)}.signature`
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("edge helpers", () => {
  it("reads a required environment variable", () => {
    vi.stubGlobal("Deno", { env: { get: (name) => ({ KEY: "v" })[name] } })

    expect(env("KEY")).toBe("v")
    expect(() => env("MISSING")).toThrow("MISSING is not set")
  })

  it("answers JSON with CORS headers", async () => {
    const res = json({ ok: true }, 201, { "Cache-Control": "no-store" })

    expect(res.status).toBe(201)
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*")
    expect(res.headers.get("Cache-Control")).toBe("no-store")
    expect(await res.json()).toEqual({ ok: true })
  })

  it("answers the preflight and turns a thrown error into JSON", async () => {
    const handler = handle(
      async () => {
        throw new Error("Boom")
      },
      { fallbackError: "Failed" },
    )

    const preflight = await handler(request({}, "OPTIONS"))
    expect(preflight.headers.get("Access-Control-Allow-Methods")).toContain(
      "POST",
    )

    const res = await handler(request())
    expect(res.status).toBe(500)
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*")
    expect(await res.json()).toEqual({ error: "Boom" })

    const silent = handle(async () => {
      throw "nothing useful"
    })
    expect(await (await silent(request())).json()).toEqual({
      error: "Unexpected error",
    })
  })

  it("describes a failed upstream call with the start of its body", async () => {
    const error = await upstreamError(
      "Deepgram",
      new Response("x".repeat(300), { status: 402 }),
    )

    expect(error.message).toBe(`Deepgram 402: ${"x".repeat(200)}`)
  })

  it("reads the bearer token and its role", () => {
    const token = jwt({ role: "service_role", sub: "1" })
    const req = request({ Authorization: `Bearer ${token}` })

    expect(bearerToken(req)).toBe(token)
    expect(callerRole(req)).toBe("service_role")
    expect(callerRole(request())).toBeNull()
    expect(callerRole(request({ Authorization: "Bearer junk" }))).toBeNull()
  })

  it("asks the client who the token belongs to, never trusting the body", async () => {
    const getUser = vi.fn(async () => ({ data: { user: { id: "u1" } } }))
    const client = { auth: { getUser } }

    expect(
      await currentUser(client, request({ Authorization: "Bearer t" })),
    ).toEqual({ id: "u1" })
    expect(getUser).toHaveBeenCalledWith("t")
    expect(await currentUser(client, request())).toBeNull()
  })

  it("takes the caller's IP from Cloudflare before what the caller sent", () => {
    expect(
      clientIp(
        request({
          "cf-connecting-ip": "203.0.113.7",
          "x-forwarded-for": "1.2.3.4, 203.0.113.7",
        }),
      ),
    ).toBe("203.0.113.7")
    expect(
      clientIp(request({ "x-forwarded-for": " 1.2.3.4 , 10.0.0.1" })),
    ).toBe("1.2.3.4")
    expect(clientIp(request())).toBeNull()
  })

  it("recognizes the local stack", () => {
    expect(isLocalStack("http://kong:8000")).toBe(true)
    expect(isLocalStack("http://127.0.0.1:54321")).toBe(true)
    expect(isLocalStack("https://abc.supabase.co")).toBe(false)
  })
})

describe("sendEmails", () => {
  const options = { apiKey: "re_key", from: "App <hi@app.dev>" }

  it("sends a batch in one request, each from the sender", async () => {
    const fetch = vi.fn(async () => new Response("{}"))
    vi.stubGlobal("fetch", fetch)

    await sendEmails(
      [
        { to: "a@x.dev", subject: "A", text: "a" },
        { to: "b@x.dev", subject: "B", text: "b" },
      ],
      options,
    )

    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe("https://api.resend.com/emails/batch")
    expect(init.headers.Authorization).toBe("Bearer re_key")
    expect(JSON.parse(init.body).map((email) => email.from)).toEqual([
      options.from,
      options.from,
    ])
  })

  it("sends nothing for no emails", async () => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)

    await sendEmails([], options)

    expect(fetch).not.toHaveBeenCalled()
  })

  it("throws an EmailError with Resend's status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("daily quota", { status: 429 })),
    )

    const error = await sendEmails(
      [{ to: "a@x.dev", subject: "A", text: "a" }],
      options,
    ).catch((err) => err)

    expect(error).toBeInstanceOf(EmailError)
    expect(error.status).toBe(429)
  })
})

describe("eraseUser", () => {
  function fakeStorage(files) {
    const removed = []
    const bucket = (name) => ({
      async list(folder) {
        const prefix = `${name}/${folder}/`
        const entries = new Map()
        for (const path of files) {
          if (!path.startsWith(prefix)) continue
          const [head, ...rest] = path.slice(prefix.length).split("/")
          entries.set(head, { name: head, id: rest.length ? null : head })
        }
        return { data: [...entries.values()], error: null }
      },
      async remove(paths) {
        for (const path of paths) {
          const full = `${name}/${path}`
          files.splice(files.indexOf(full), 1)
          removed.push(full)
        }
        return { error: null }
      },
    })
    return { from: bucket, removed }
  }

  it("deletes the user's folders in each bucket, then the user", async () => {
    const files = [
      "avatars/u1/me.png",
      "photos/u1/2025/a.jpg",
      "photos/u1/b.jpg",
      "photos/u2/c.jpg",
    ]
    const storage = fakeStorage(files)
    const deleteUser = vi.fn(async () => ({ error: null }))

    await eraseUser({ storage, auth: { admin: { deleteUser } } }, "u1", {
      buckets: ["avatars", "photos"],
    })

    expect(files).toEqual(["photos/u2/c.jpg"])
    expect(deleteUser).toHaveBeenCalledWith("u1")
  })

  it("keeps the user when their files can't be removed", async () => {
    const deleteUser = vi.fn()
    const storage = {
      from: () => ({
        list: async () => ({ data: null, error: new Error("denied") }),
      }),
    }

    await expect(
      eraseUser({ storage, auth: { admin: { deleteUser } } }, "u1", {
        buckets: ["avatars"],
      }),
    ).rejects.toThrow("denied")
    expect(deleteUser).not.toHaveBeenCalled()
  })
})

describe("Apple's tokens", () => {
  const TEAM = "TEAM123456"
  const KEY_ID = "KEY1234567"
  const SERVICES_ID = "com.example.web"

  async function appleKey() {
    const pair = await crypto.subtle.generateKey(
      { name: "ECDSA", namedCurve: "P-256" },
      true,
      ["sign", "verify"],
    )
    const pkcs8 = new Uint8Array(
      await crypto.subtle.exportKey("pkcs8", pair.privateKey),
    )
    const body = btoa(String.fromCharCode(...pkcs8))
    return {
      publicKey: pair.publicKey,
      key: {
        teamId: TEAM,
        keyId: KEY_ID,
        privateKey: `-----BEGIN PRIVATE KEY-----\\n${body}\\n-----END PRIVATE KEY-----`,
      },
    }
  }

  const decode = (part) =>
    JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")))

  function fakeTable(rows = []) {
    const saved = []
    const deleted = []
    return {
      saved,
      deleted,
      client: {
        from: () => ({
          upsert: async (row) => {
            saved.push(row)
            return { error: null }
          },
          select: () => ({ eq: async () => ({ data: rows, error: null }) }),
          delete: () => ({
            eq: async (column, value) => {
              deleted.push({ [column]: value })
              return { error: null }
            },
          }),
        }),
      },
    }
  }

  function appleAnswers(...answers) {
    const fetch = vi.fn()
    for (const answer of answers) fetch.mockResolvedValueOnce(answer)
    vi.stubGlobal("fetch", fetch)
    return fetch
  }

  it("reads the key from the environment, or nothing without it", () => {
    const values = {
      APPLE_TEAM_ID: TEAM,
      APPLE_KEY_ID: KEY_ID,
      APPLE_PRIVATE_KEY: "pem",
    }
    vi.stubGlobal("Deno", { env: { get: (name) => values[name] } })
    expect(appleKeyFromEnv()).toEqual({
      teamId: TEAM,
      keyId: KEY_ID,
      privateKey: "pem",
    })

    vi.stubGlobal("Deno", { env: { get: () => undefined } })
    expect(appleKeyFromEnv()).toBeNull()
  })

  it("signs a client secret Apple can check with the key", async () => {
    const { key, publicKey } = await appleKey()
    const NOW = 1_800_000_000_000

    const secret = await appleClientSecret(key, SERVICES_ID, NOW)

    const [header, claims, signature] = secret.split(".")
    expect(decode(header)).toEqual({ alg: "ES256", kid: KEY_ID })
    expect(decode(claims)).toEqual({
      iss: TEAM,
      iat: 1_800_000_000,
      exp: 1_800_000_300,
      aud: "https://appleid.apple.com",
      sub: SERVICES_ID,
    })
    const bytes = Uint8Array.from(
      atob(signature.replace(/-/g, "+").replace(/_/g, "/")),
      (char) => char.charCodeAt(0),
    )
    expect(
      await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        publicKey,
        bytes,
        new TextEncoder().encode(`${header}.${claims}`),
      ),
    ).toBe(true)
  })

  it("keeps the refresh token of the caller's own Apple account", async () => {
    const { key } = await appleKey()
    const fetch = appleAnswers({
      ok: true,
      json: async () => ({
        refresh_token: "refresh",
        id_token: jwt({ sub: "apple-1" }),
      }),
    })
    const { client, saved } = fakeTable()
    const user = {
      id: "u1",
      identities: [{ provider: "apple", identity_data: { sub: "apple-1" } }],
    }

    await saveAppleToken(
      client,
      user,
      {
        code: "code",
        idToken: jwt({ aud: SERVICES_ID }),
        redirectUri: "https://app.example.com",
      },
      key,
    )

    const [url, { body }] = fetch.mock.calls[0]
    expect(url).toBe("https://appleid.apple.com/auth/token")
    expect(Object.fromEntries(body)).toMatchObject({
      client_id: SERVICES_ID,
      code: "code",
      grant_type: "authorization_code",
      redirect_uri: "https://app.example.com",
    })
    expect(saved).toEqual([
      { user_id: "u1", client_id: SERVICES_ID, refresh_token: "refresh" },
    ])
  })

  it("refuses an Apple account that isn't the caller's", async () => {
    const { key } = await appleKey()
    appleAnswers({
      ok: true,
      json: async () => ({
        refresh_token: "refresh",
        id_token: jwt({ sub: "someone-else" }),
      }),
    })
    const { client, saved } = fakeTable()

    await expect(
      saveAppleToken(
        client,
        { id: "u1", identities: [] },
        { code: "code", idToken: jwt({ aud: SERVICES_ID }) },
        key,
      ),
    ).rejects.toThrow("isn't one of the user's ways in")
    expect(saved).toEqual([])
  })

  it("revokes and forgets each token kept, counting one Apple forgot as revoked", async () => {
    const { key } = await appleKey()
    const fetch = appleAnswers(
      { ok: true },
      { ok: false, status: 400, text: async () => '{"error":"invalid_grant"}' },
    )
    const { client, deleted } = fakeTable([
      { client_id: SERVICES_ID, refresh_token: "web" },
      { client_id: "com.example.app", refresh_token: "ios" },
    ])

    await revokeAppleTokens(client, "u1", key)

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      "https://appleid.apple.com/auth/revoke",
      "https://appleid.apple.com/auth/revoke",
    ])
    expect(Object.fromEntries(fetch.mock.calls[1][1].body)).toMatchObject({
      client_id: "com.example.app",
      token: "ios",
      token_type_hint: "refresh_token",
    })
    expect(deleted).toEqual([{ user_id: "u1" }])
  })

  it("stops the erasure when Apple refuses to revoke", async () => {
    const { key } = await appleKey()
    appleAnswers({ ok: false, status: 401, text: async () => "invalid_client" })
    const { client } = fakeTable([
      { client_id: SERVICES_ID, refresh_token: "t" },
    ])
    client.auth = { admin: { deleteUser: vi.fn() } }

    await expect(eraseUser(client, "u1", { apple: key })).rejects.toThrow(
      "Apple 401",
    )
    expect(client.auth.admin.deleteUser).not.toHaveBeenCalled()
  })
})
