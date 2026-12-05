import type { BaseEntity, EntitiesState, Middleware } from "../store"

/**
 * A generic event dispatched through the store.
 */
export interface MultiplayerEvent {
  type: string
  payload?: unknown
  fromServer?: boolean
  [key: string]: unknown
}

/** The part of the Web Storage API the middleware uses. */
export interface SessionStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/**
 * Configuration options for the multiplayer middleware.
 */
export interface MultiplayerMiddlewareConfig {
  /**
   * WebSocket server URL.
   * Defaults to ws://<current-hostname>:3000 (wss:// on an https:// page).
   */
  serverUrl?: string

  /**
   * The room to join, on a server with rooms. Without it, the room of the stored
   * session, or a new one.
   */
  room?: string

  /**
   * `"host"` makes this store the authority on a server in relay mode (a
   * projector tab): it connects at once, hears the players' events and sends
   * them, and its own, to the players. Needs `hostKey`.
   *
   * @default "player"
   */
  role?: "player" | "host"

  /** The server's `hostKey`, with `role: "host"`. A wrong one ends the session with `"notHost"`. */
  hostKey?: string

  /**
   * The first delay (in milliseconds) before reconnecting after the connection
   * drops; each failed attempt doubles it, up to `maxReconnectionDelay`, and
   * the actual wait is a random fraction of it.
   *
   * @default 1000
   */
  reconnectionDelay?: number

  /**
   * The longest reconnection delay, in milliseconds.
   *
   * @default 30000
   */
  maxReconnectionDelay?: number

  /**
   * Where the player's session (token and room) is kept, to come back as the
   * same player after a reload. `null` keeps nothing.
   *
   * @default sessionStorage
   */
  storage?: SessionStorage | null

  /**
   * Event types that should NOT be sent to the server.
   */
  blacklist?: string[]

  /**
   * Event types that SHOULD be sent to the server.
   * If provided, only these events are sent.
   */
  whitelist?: string[]

  /**
   * Custom predicate to decide whether an event
   * should be sent to the server.
   */
  filter?: (event: MultiplayerEvent) => boolean
}

/**
 * Creates the multiplayer middleware.
 */
export function multiplayerMiddleware<
  T extends BaseEntity = BaseEntity,
  S extends EntitiesState<T> = EntitiesState<T>,
>(config?: MultiplayerMiddlewareConfig): Middleware<T, S>

/** Dispatched with `fromServer` once the server has said who this client is. */
export interface SessionStartPayload {
  playerId: string
  /** `""` on a server without rooms. */
  room: string
}

/** `sessionStart` on a host: it is no player, so it has no `playerId`. */
export interface HostSessionStartPayload {
  /** `""` on a server without rooms. */
  room: string
}

/** Dispatched with `fromServer` when the server turned the client away for good. */
export interface SessionEndPayload {
  /** `"replaced"`: the same player, or a newer host, connected elsewhere. `"notHost"`: wrong `hostKey`. */
  reason: "full" | "replaced" | "roomMissing" | "notHost"
}
