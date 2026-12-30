import type { Api } from "./api"
import type { AnyEvents, Notify } from "./events"

/**
 * What every entity has. Declare an entity's other fields on its own interface:
 *
 * ```ts
 * interface CounterEntity extends BaseEntity {
 *   type: "Counter"
 *   value: number
 * }
 * ```
 *
 * The store gives each entity its key in the state as `id`, so it can be left
 * out of the initial entities; handlers always receive it (see `Stored`).
 */
export interface BaseEntity {
  type: string
  id?: string
  /**
   * Opts the entity out of a pause: the store stops handing out `update`
   * events while the world is halted, and an entity that says this keeps
   * receiving them. It is for overlays and menus; anything that moves should
   * leave it off so that it stops.
   */
  updatesWhilePaused?: boolean
}

/** An entity as the store holds it, and as handlers receive it: with its id. */
export type Stored<TEntity extends BaseEntity> = TEntity & { id: string }

/**
 * Event structure
 */
export interface Event<T = any> {
  type: string
  payload?: T
}

/**
 * An event handler: it receives the entity, the event's payload and the api.
 */
export type EventHandler<
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> = (entity: Stored<TEntity>, payload: any, api: TApi) => unknown

/**
 * Any type for one kind of entity: its event handlers, by event name, and its
 * `render`. The store checks `types` against it.
 *
 * For rigour, declare a type's events and payloads with a `type` alias (an
 * interface does not fit `types`) and write the type against it:
 *
 * ```ts
 * type CounterType = {
 *   add: (entity: CounterEntity, amount: number) => void
 * }
 * const Counter: CounterType = {
 *   add(entity, amount) {
 *     entity.value += amount
 *   },
 * }
 * ```
 *
 * As a shorthand, `satisfies` infers the entity and the api without the
 * declaration, but neither lists the events nor types unannotated payloads:
 *
 * ```ts
 * const Counter = {
 *   add(entity, amount: number) {
 *     entity.value += amount
 *   },
 * } satisfies EntityType<CounterEntity, AppApi>
 * ```
 */
export type EntityType<
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> = {
  /** Draws the entity. Unlike an event handler, it receives the api second. */
  render?: Renderer<TEntity, TApi>
  [member: string]: EventHandler<TEntity, TApi> | undefined
}

/** A type's `render`: it receives the entity and the api. */
export type Renderer<
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> = (entity: Stored<TEntity>, api: TApi) => unknown

/**
 * A behavior: a type, or a function that extends the type it is given. A type
 * can also be an array of behaviors, applied in order: `[Chart, withRealtime]`.
 */
export type Behavior<
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> =
  | EntityType<TEntity, TApi>
  | ((type: EntityType<TEntity, TApi>) => EntityType<TEntity, TApi>)

/** What the store's `types` holds for one type name: a behavior, or several. */
export type TypeDefinition<
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> = Behavior<TEntity, TApi> | Behavior<TEntity, TApi>[]

/**
 * A behavior for any entity. A handler that accepts some entity also accepts
 * `never`, and a function that extends some type can be handed `never`, so
 * every behavior fits here, whatever entity it is for.
 */
export type AnyBehavior =
  EntityType<never, never> | ((type: never) => EntityType<never, never>)

/** A type definition for any entity: a behavior, or several. */
export type AnyTypeDefinition = AnyBehavior | AnyBehavior[]

/**
 * What each member of a type must be, told by its name: `render(props, api)`
 * draws the type, and a type's props are its entity; any other `render…` is
 * a sub-renderer, `renderX(props, ownProps, api)`, which keeps the types it
 * declares; every other member handles an event.
 */
export type CheckedType<
  TType,
  TEntity extends BaseEntity = BaseEntity,
  TApi extends Api = Api,
> = {
  [K in keyof TType]: K extends "render"
    ? Renderer<TEntity, TApi>
    : K extends `render${string}`
      ? TType[K]
      : EventHandler<TEntity, TApi>
}

/**
 * For TypeScript only. At runtime it hands back the behavior it is given, and
 * JavaScript apps never need it: it exists so that TypeScript can check a
 * behavior that a plain annotation cannot describe, the same trick as Vue's
 * `defineComponent` or Vite's `defineConfig`.
 *
 * Why it is needed: an annotation such as `EntityType<ScoreboardEntity, AppApi>`
 * checks every member as an event handler, `(entity, payload, api)`. That is
 * wrong for a template's sub-renderers, `renderX(props, ownProps, api)`,
 * whose first parameter is the component's props rather than the entity, so
 * the annotation rejects them. TypeScript cannot exempt members by their name
 * in an annotation; it can only check them one by one after inferring the
 * object, which takes a generic function. This is that function.
 *
 * What it checks, member by member: `render(props, api)` takes the entity as
 * its props; any other `render…` keeps the types it declares; every other
 * member is an event handler, whose entity and api are inferred. Inside its
 * methods, `this` is the behavior itself.
 *
 * Use it only for a behavior whose sub-renderers take props; otherwise an
 * annotation is enough. It takes the entity and the api first, then the
 * behavior, because TypeScript cannot infer the behavior while being told
 * the rest:
 *
 * ```ts
 * export const Scoreboard = defineType<ScoreboardEntity, AppApi>()({
 *   ...template, // renderScoreboard(props, api), renderContender(props, speaker, api), ...
 *   render(props, api) {
 *     return this.renderScoreboard({ ...props, memory: readMemory(api) }, api)
 *   },
 * })
 * ```
 *
 * The result is an `EntityType` for the entity, so it goes wherever a
 * behavior goes: in the store's `types`, or in a list of behaviors such as
 * `[Chat, handlers, fsm(states), defineType<DebateEntity, AppApi>()({ ... })]`.
 */
export function defineType<
  TEntity extends BaseEntity,
  TApi extends Api = Api,
>(): <TType>(
  behavior: CheckedType<TType, TEntity, TApi> & ThisType<TType>,
) => EntityType<TEntity, TApi>

/**
 * System definition with event handlers
 */
export type System<TState extends EntitiesState = EntitiesState> = {
  [K: string]: (state: TState, payload: any, api: Api) => void
}

/**
 * State structure (entities indexed by ID)
 */
export type EntitiesState<TEntity extends BaseEntity = BaseEntity> = {
  [id: string]: TEntity
}

/**
 * The store's `types`. In a typed store, each entity's type name takes a type
 * for that entity, so `types: { Counter }` checks `Counter` against
 * `CounterEntity`. Names no entity has, such as a page rendered by name, take
 * any type.
 */
export type TypesConfig<
  TEntity extends BaseEntity = BaseEntity,
  TState extends EntitiesState<TEntity> = EntitiesState<TEntity>,
  TEvents = AnyEvents,
> = string extends TEntity["type"]
  ? { [typeName: string]: AnyTypeDefinition }
  : {
      [TName in TEntity["type"]]?: TypeDefinition<
        Extract<TEntity, { type: TName }>,
        Api<TEntity, TState, TEvents>
      >
    } & { [typeName: string]: unknown }

/**
 * Whether each event triggers an update, or updates are batched until `update()` is called.
 */
export type UpdateMode = "auto" | "manual"

/**
 * How an event's changes are copied.
 *
 * - `"structural-sharing"` (default) applies each event to a draft proxy, so only the entities
 *   that actually changed are copied. Unchanged entities keep their previous reference, which keeps
 *   reference-equality change detection cheap. Best for UI stores.
 * - `"copy-on-dispatch"` deep-copies each entity the first time an event hands it to a handler or a
 *   system, and applies the event to the copy without a proxy. Entities nothing touches are not
 *   copied, and there is no per-entity proxy overhead, so it scales better when thousands of
 *   entities change every frame, as in a game simulation.
 *
 * Under both strategies each event is a transaction: its handlers read, through the api, the state
 * as the previous event left it, and the next event reads what they changed.
 */
export type UpdateStrategy = "structural-sharing" | "copy-on-dispatch"

/**
 * Store configuration
 */
export interface StoreConfig<
  TEntity extends BaseEntity = BaseEntity,
  TState extends EntitiesState<TEntity> = EntitiesState<TEntity>,
  TEvents = AnyEvents,
> {
  // The entity type comes from the type arguments, `entities` or
  // `middlewares`, never from `types`, which are checked against it.
  types?: NoInfer<TypesConfig<TEntity, TState, TEvents>>
  /** The initial entities. With `autoCreateEntities`, those the store creates itself can be left out. */
  entities?: Partial<TState>
  systems?: System<TState>[]
  middlewares?: Middleware<TEntity, TState>[]
  autoCreateEntities?: boolean
  updateMode?: UpdateMode
  updateStrategy?: UpdateStrategy
  /** Freezes the state after each event under structural sharing, so a write outside a handler throws. */
  devMode?: boolean
}

/**
 * Listener function for state updates
 */
export type Listener = () => void

/**
 * Unsubscribe function
 */
export type Unsubscribe = () => void

/**
 * Base store interface
 */
export interface Store<
  TEntity extends BaseEntity = BaseEntity,
  TState extends EntitiesState<TEntity> = EntitiesState<TEntity>,
  TEvents = AnyEvents,
> {
  subscribe: (listener: Listener) => Unsubscribe
  update: () => Event[]
  /** Sends an event; told the store's events, it checks them (see `Notify`). */
  notify: Notify<TEvents, TEntity>
  dispatch: (event: Event) => void
  getTypes: () => Record<string, EntityType>
  getType: (typeName: string) => EntityType
  setType: (typeName: string, type: AnyTypeDefinition) => void
  getState: () => TState
  getEntity: {
    <TId extends keyof TState & string>(
      id: TId,
    ): Stored<TState[TId]> | undefined
    (id: string): Stored<TEntity> | undefined
  }
  setState: (nextState: TState) => void
  /** Sends `destroy` to every entity, then puts the initial ones back with their `create`. */
  reset: () => void
  _api?: Api<TEntity, TState, TEvents>
  extras?: Record<string, any>
}

/**
 * Middleware function type: takes the store and returns it, changed or wrapped. One that
 * only looks at events replaces `dispatch` with a function that calls the previous one.
 * The first middleware wraps all the others, so events pass through them in order.
 */
export type Middleware<
  TEntity extends BaseEntity = BaseEntity,
  TState extends EntitiesState<TEntity> = EntitiesState<TEntity>,
> = (store: Store<TEntity, TState>) => Store<TEntity, TState>

/**
 * Built-in event payloads
 */
export interface MorphEventPayload {
  id: string
  type: string
}

export type AddEventPayload<TEntity extends BaseEntity = BaseEntity> =
  TEntity & {
    id: string
  }

export type RemoveEventPayload = string

/**
 * Creates a store to manage state and events. Told the app's events as a
 * third type argument, its `notify` and its handlers' api check them:
 * `createStore<AppEntity, AppState, AppEvents>({ ... })`.
 */
export function createStore<
  TEntity extends BaseEntity = BaseEntity,
  TState extends EntitiesState<TEntity> = EntitiesState<TEntity>,
  TEvents = AnyEvents,
>(
  config: StoreConfig<TEntity, TState, TEvents>,
): Store<TEntity, TState, TEvents>
