import type {
  HostSessionStartPayload,
  SessionEndPayload,
  SessionStartPayload,
} from "../types/client/multiplayer-middleware"
import { multiplayerMiddleware } from "../types/client/multiplayer-middleware"
import { stampSender } from "../types/client/sender"
import { createStore } from "../types/store"

const store = createStore({
  entities: {},
  middlewares: [
    multiplayerMiddleware({
      serverUrl: "wss://example.com/ws",
      room: "ABCD",
      reconnectionDelay: 500,
      maxReconnectionDelay: 10_000,
      storage: null,
      whitelist: ["markPlace"],
    }),
  ],
})
store.notify("markPlace", { cell: 4 })

createStore({
  entities: {},
  middlewares: [
    multiplayerMiddleware({
      serverUrl: "wss://example.com/ws",
      role: "host",
      hostKey: "projector",
    }),
  ],
})
const hostStart: HostSessionStartPayload = { room: "ABCD" }
const notHost: SessionEndPayload = { reason: "notHost" }
// @ts-expect-error - not a role
multiplayerMiddleware({ role: "referee" })

const start: SessionStartPayload = { playerId: "p1", room: "" }
const end: SessionEndPayload = { reason: "replaced" }
// @ts-expect-error - not a reason
const wrong: SessionEndPayload = { reason: "bored" }

const stamped: { cell: number; playerId: string } = stampSender(
  { cell: 4 },
  "p1",
)
const bare: { playerId: string } = stampSender(undefined, "p1")
const text: string = stampSender("hi", "p1")

// @ts-expect-error - not an option
multiplayerMiddleware({ nope: true })

export { bare, end, hostStart, notHost, stamped, start, text, wrong }
