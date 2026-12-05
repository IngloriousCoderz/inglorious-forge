import type { BaseEntity, Store, StoreConfig } from "@inglorious/store"

/** Node's `http.Server`, or anything `ws` can attach to. */
export interface HttpServer {
  listen(...args: unknown[]): unknown
  close(callback?: (error?: Error) => void): unknown
  address(): unknown
}

/** An event a client sent, as the server reads it. */
export interface ClientEvent {
  type: string
  payload?: unknown
}

export interface Logger {
  info(...args: unknown[]): void
  warn(...args: unknown[]): void
  error(...args: unknown[]): void
}

export interface ServerOptions<TEntity extends BaseEntity = BaseEntity> {
  /** The store config each room starts from, or a function making one per room code. */
  game: StoreConfig<TEntity> | ((room: string) => StoreConfig<TEntity>)
  /** Attach to this HTTP server (to serve your build from the same port) instead of making one. */
  server?: HttpServer
  /** Only upgrade requests on this path, such as `"/ws"`. Defaults to any path. */
  path?: string
  /**
   * The event types clients may send, or a predicate. Defaults to every event
   * but the server's own (`playerJoin`, `playerLeave`, `stateInit`, `stateSync`)
   * and those each store makes for itself (`update`, `create`, `destroy`), which
   * are never accepted.
   */
  acceptedEvents?: string[] | ((event: ClientEvent) => boolean)
  /** Players per room at once, disconnected players' reserved slots included. @default Infinity */
  maxPlayers?: number
  /** Bigger messages close the socket (code 1009). @default 16384 */
  maxPayloadBytes?: number
  /** Token bucket per socket; after `graceSeconds` of steady excess the socket is closed (code 4008). @default { perSecond: 30, burst: 60, graceSeconds: 5 } */
  rate?: { perSecond?: number; burst?: number; graceSeconds?: number }
  /** How long a disconnected player's slot waits for them to reconnect. @default 60 */
  reserveSeconds?: number
  /** Ping interval; a socket missing one pong is cut. @default 25 */
  heartbeatSeconds?: number
  /**
   * A store per room code. A client asking for no room gets a new one; one
   * asking for a code that doesn't exist is closed (code 4004). Empty rooms
   * are dropped after `idleSeconds`.
   * @default false
   */
  rooms?: boolean | { idleSeconds?: number; codeLength?: number }
  /** Every so many seconds, send everyone the whole state to undo drift. `0` never. @default 0 */
  snapshotSeconds?: number
  /** Ticks per second, each notifying `update` with the seconds passed. `0` never. @default 60 */
  fps?: number
  /** @default console */
  logger?: Logger
  /** The clock, in milliseconds, for tests. @default Date.now */
  now?: () => number
}

export interface Room<TEntity extends BaseEntity = BaseEntity> {
  code: string
  store: Store<TEntity>
}

export interface MultiplayerServer<TEntity extends BaseEntity = BaseEntity> {
  httpServer: HttpServer
  /** The open rooms by code; the only room is `""` without rooms. */
  rooms: Map<string, Room<TEntity>>
  /** Starts listening; `0` picks a free port. Resolves to the port. */
  listen(port?: number): Promise<number>
  /** Stops ticking, closes every socket, and the HTTP server if it made it. */
  close(): Promise<void>
}

export function createServer<TEntity extends BaseEntity = BaseEntity>(
  options: ServerOptions<TEntity>,
): MultiplayerServer<TEntity>
