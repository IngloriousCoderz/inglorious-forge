// @vitest-environment node
import { Readable } from "node:stream"

import { describe, expect, it } from "vitest"

import { createRequest } from "./api.js"

function incoming(method, body = "") {
  const req = Readable.from(body ? [Buffer.from(body)] : [])
  req.method = method
  req.url = "/thanks/?from=form"
  req.headers = { host: "localhost:3000" }
  req.socket = {}
  return req
}

describe("createRequest", () => {
  it("turns a POST into a Request that reads its body", async () => {
    const request = createRequest(incoming("POST", "name=Ada&answer=42"))

    expect(request.method).toBe("POST")
    expect(request.url).toBe("http://localhost:3000/thanks/?from=form")
    expect(await request.text()).toBe("name=Ada&answer=42")
  })

  it("leaves a GET without a body", () => {
    const request = createRequest(incoming("GET"))

    expect(request.method).toBe("GET")
    expect(request.body).toBeNull()
  })
})
