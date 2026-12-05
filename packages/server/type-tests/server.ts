import type { BaseEntity } from "@inglorious/store"

import { createServer } from "../types/index"

interface Board extends BaseEntity {
  marks: Record<number, string>
}

const server = createServer<Board>({
  game: { types: {}, entities: { board: { type: "Board", marks: {} } } },
  path: "/ws",
  acceptedEvents: ["markPlace"],
  maxPlayers: 8,
  rate: { perSecond: 20 },
  rooms: { idleSeconds: 300 },
  snapshotSeconds: 5,
  fps: 20,
})
const port: Promise<number> = server.listen(3000)
const marks = server.rooms.get("ABCD")?.store.getState().board?.marks
void server.close()

createServer({
  game: (room) => ({ entities: { info: { type: `Info${room}` } } }),
  acceptedEvents: (event) => event.type !== "add",
  rooms: true,
})

const relay = createServer({ mode: "relay", hostKey: "projector", rooms: true })
const hasHost: boolean | undefined = relay.rooms.get("ABCD")?.hasHost

// @ts-expect-error - a relay needs a host key
createServer({ mode: "relay" })

// @ts-expect-error - a relay has no store to tick
createServer({ mode: "relay", hostKey: "k", fps: 30 })

// @ts-expect-error - a game is required
createServer({})

// @ts-expect-error - not an option
createServer({ game: {}, nope: true })

export { hasHost, marks, port }
