/**
 * @vitest-environment jsdom
 */
import { createStore } from "@inglorious/store"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { Clock } from "."

const START = Date.UTC(2027, 2, 15)

describe("clock", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function setup(clock = {}) {
    const Page = {
      clockTick(entity, now) {
        entity.seen = now
      },
    }
    return createStore({
      types: { Clock, Page },
      entities: {
        clock: { type: "Clock", ...clock },
        page: { type: "Page" },
      },
    })
  }

  it("has the time from the start, and ticks every second", () => {
    const store = setup()
    expect(store.getState().clock.now).toBe(START)

    vi.advanceTimersByTime(1000)
    expect(store.getState().clock.now).toBe(START + 1000)

    store.notify("remove", "clock")
  })

  it("ticks at its own interval, and tells every type", () => {
    const store = setup({ intervalMs: 15_000 })

    vi.advanceTimersByTime(14_999)
    expect(store.getState().clock.now).toBe(START)
    expect(store.getState().page.seen).toBeUndefined()

    vi.advanceTimersByTime(1)
    expect(store.getState().clock.now).toBe(START + 15_000)
    expect(store.getState().page.seen).toBe(START + 15_000)

    store.notify("remove", "clock")
  })

  it("stops once removed", () => {
    const store = setup()
    store.notify("remove", "clock")
    expect(vi.getTimerCount()).toBe(0)
  })

  it("does not start a second timer when created again", () => {
    const api = { notify: vi.fn() }
    const entity = { id: "again", type: "Clock" }
    Clock.create(entity, undefined, api)
    Clock.create(entity, undefined, api)
    expect(vi.getTimerCount()).toBe(1)
    Clock.destroy(entity)
  })

  it("has the time but no timer on a server", () => {
    vi.stubGlobal("window", undefined)
    const entity = { id: "server", type: "Clock" }
    Clock.create(entity, undefined, { notify: vi.fn() })
    expect(entity.now).toBe(START)
    expect(vi.getTimerCount()).toBe(0)
  })
})
