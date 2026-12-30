---
title: API Reference
description: Detailed API documentation for Inglorious Store.
---

# API Reference

## `createStore(options)`

Creates a new Inglorious Store instance. Returns a Redux-compatible store.

```javascript
const store = createStore({
  types, // Object: entity type definitions
  entities, // Object: initial entities
  systems, // Array: handlers that see every entity at once (optional)
  middlewares, // Array: functions that wrap the store (optional)
  autoCreateEntities, // Boolean: an entity for each type that has none (optional)
  updateMode, // String: 'auto' | 'manual' (optional)
  updateStrategy, // String: 'structural-sharing' | 'copy-on-dispatch' (optional)
  devMode, // Boolean: freeze the state after each event (optional)
})
```

### Options

#### `types`

Object defining entity type behaviors, by the name the entities' `type` holds. Each type is a behavior object or array of behaviors:

```javascript
const types = {
  TodoList: {
    todoAdd(entity, text) {
      entity.todos.push({ id: Date.now(), text, done: false })
    },
    todoRemove(entity, id) {
      entity.todos = entity.todos.filter((t) => t.id !== id)
    },
  },
  Counter: {
    increment(entity) {
      entity.value++
    },
  },
}
```

#### `entities`

Object containing initial entity instances. With `autoCreateEntities`, the ones the store creates itself can be left out:

```javascript
const entities = {
  workTodos: { type: "TodoList", todos: [] },
  personalTodos: { type: "TodoList", todos: [] },
  counter: { type: "Counter", value: 0 },
}
```

#### `systems` (optional)

Array of handlers that receive every entity at once, `(entities, payload, api)`, after the entities' own handlers for the same event:

```javascript
const systems = [
  {
    taskComplete(entities, taskId, api) {
      entities.stats.completed++
    },
  },
]

const store = createStore({ types, entities, systems })
```

See [Systems](/advanced/systems).

#### `middlewares` (optional)

Array of functions that each take the store and return it, changed or wrapped. One that only cares about events replaces `dispatch` with a function that calls the previous one; one that cares about rendering can wrap `subscribe`, as `withTransitions` from `@inglorious/ui` does. The first middleware wraps all the others, so events pass through them in the order they are listed:

```javascript
const logger = (store) => {
  const next = store.dispatch
  store.dispatch = (event) => {
    console.log(event.type, event.payload)
    return next(event)
  }
  return store
}

const store = createStore({
  types,
  entities,
  middlewares: [logger, withTransitions()],
})
```

`notify` goes through `dispatch`, so a middleware sees every event, including those handlers notify. Not calling `next` stops an event. Middlewares with options are factories that return the middleware, like `withTransitions({ routes })` and `multiplayerMiddleware(config)`.

#### `autoCreateEntities` (optional)

Boolean flag to automatically create singleton entities for types not defined in `entities`:

```javascript
const store = createStore({
  types: {
    Settings: {
      themeChange(e, t) {
        e.theme = t
      },
    },
    Analytics: {
      track(e, ev) {
        e.events.push(ev)
      },
    },
  },
  entities: {},
  autoCreateEntities: true,
})

// Automatically creates:
// settings: { type: "Settings" }
// analytics: { type: "Analytics" }
```

The entity's id is the type's name in camel case. A type added later with `setType` gets its entity then, unless one of that type exists.

**Use when:**

- ✅ Building web apps with singleton services
- ❌ Managing multiple instances (game development)
- ❌ When you need fine-grained initial state

#### `updateMode` (optional)

Controls when the store notifies subscribers:

- **`'auto'`** (default) - Subscribers notified after each event
- **`'manual'`** - Call `store.update()` to batch updates

```javascript
const store = createStore({
  types,
  entities,
  updateMode: "manual",
})

// Multiple events, single update
store.notify("playerMove", { x: 100, y: 50 })
store.notify("enemyAttack", { damage: 10 })
store.update() // Subscribers notified once
```

#### `updateStrategy` (optional)

Controls how the state is copied before queued events are applied:

- **`'structural-sharing'`** (default) - Events are applied to a draft proxy, so only the
  entities that actually changed are copied. Untouched entities keep their previous reference,
  which makes reference-equality change detection cheap. Best for UI stores.
- **`'copy-on-dispatch'`** - Each entity is deep-copied the first time an event is dispatched to
  it, or a system reads it, and events are applied to the copy without a proxy. Entities nothing
  touches are not copied. Writing to a plain copy costs nothing however often it happens, so it
  scales better when thousands of entities change every frame, as in a game simulation, or when
  one entity holds a large plain world: 300 organisms in one entity took 14 ms a frame through the
  proxy and 0.6 ms copied. [Inglorious Engine](https://inglorious.dev/engine/) uses it by default.

```javascript
const store = createStore({
  types,
  entities,
  updateStrategy: "copy-on-dispatch",
})
```

Under both strategies each event is a transaction: its handlers read, through `api.getEntity()`
and `api.getEntities()`, the state as the previous event left it, and the next event reads what
they changed. Subscribers are notified once the queue is empty. An entity that two events of the
same update write to is copied once more for the second, under either strategy.

**Caveats for `'copy-on-dispatch'`:**

- Plain objects, arrays, vectors and primitives are copied directly. Anything else must be
  [structured-cloneable](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm):
  DOM nodes and class instances with non-cloneable internals throw a `DataCloneError`. Keep such
  values in module scope or in a behavior factory closure instead of in the state.
- Each entity a system reads through its first argument is copied, in case it is written to. A
  system that only needs to look should read from `api.getEntities()`.
- There is no proxy, so a write after an `await` lands on the state without an event. In `devMode` the entities each update copied are frozen, so it throws instead, at the cost of one extra pass over them.

Never write to an entity obtained from `api.getEntity()`: mutate the entity passed to your
handler, or notify the other entity. An unsupported strategy throws a `TypeError` when the
store is created.

#### `devMode` (optional)

With `true`, the state is frozen, so a write to an entity a handler was not given, such as one read
with `api.getEntity()`, throws an error that names the handler and says to notify that entity
instead, and so does a write after an `await` under either strategy. A write in a render throws too. Keep it on in development:
`devMode: import.meta.env.DEV`, as apps made with `create-app` do.

A handler that throws, with this error or any other, rolls back the whole update, and the store keeps
working.

## Store Methods

### `notify(eventType, payload)`

Trigger an event. All entities with a handler for that event will process it.

```javascript
// Broadcast to all entities
store.notify("taskComplete", "task123")

// Targeted notifications
store.notify("#entityId:eventName", payload) // Specific entity
store.notify("typeName:eventName", payload) // Specific type
store.notify("type#id:eventName", payload) // Type + entity
```

### `dispatch(action)`

Redux-compatible dispatch. Use `notify()` instead (cleaner):

```javascript
store.dispatch({ type: "eventName", payload })
// Same as: store.notify("eventName", payload)
```

### `subscribe(listener)`

Redux-compatible subscription:

```javascript
const unsubscribe = store.subscribe(() => {
  console.log("State changed!", store.getState())
})

// Later:
unsubscribe()
```

### `getEntity(id)`

One entity, or `undefined`, for code outside a handler: a test driving the store, or anything holding the store rather than an event's `api`. Handlers use `api.getEntity`, which asks the store the same thing:

```javascript
store.getEntity("workTodos").todos
```

### `getState()`

Every entity by id, the Redux-compatible way:

```javascript
const state = store.getState()
console.log(state.workTodos.todos)
```

### `update()`

For `manual` update mode only. Process queued events and notify subscribers:

```javascript
const store = createStore({ types, entities, updateMode: "manual" })

store.notify("event1", payload1)
store.notify("event2", payload2)
store.update() // Subscribers notified once
```

### `setState(entities)`

Replaces every entity at once, such as state coming from a server: entities that are new get `create`, entities that are gone get `destroy`.

```javascript
store.setState({ workTodos: { type: "TodoList", todos: [] } })
```

### `reset()`

Starts the store over: every entity gets `destroy`, then the entities the store was created with are put back and get `create`. It also drops the queued events and clears a [pause](#pause-and-resume). In `manual` update mode, `create` waits for the next `update()`.

### `getType(typeName)` and `setType(typeName, type)`

Read a type as the store composed it, or replace one at runtime, as hot module reloading does. Entities of a type added later get their `create` then.

## Event Handler API

Event handlers receive three arguments:

```javascript
const types = {
  TodoList: {
    // Handler with all three arguments
    todoAdd(entity, payload, api) {
      // entity: the entity being updated (mutate freely)
      // payload: data passed to notify()
      // api: store methods
    },

    // Handlers can omit unused arguments
    refresh(entity) {
      entity.lastRefresh = Date.now()
    },
  },
}
```

### Handler Arguments

#### `entity`

The entity instance. Mutate freely — immutability is guaranteed:

```javascript
toggle(entity, id) {
  const item = entity.items.find((i) => i.id === id)
  if (item) item.done = !item.done // Looks like mutation, is immutable
}
```

#### `payload`

The data passed with the event:

```javascript
store.notify("todoAdd", "Buy milk")
// Handler receives "Buy milk" as payload

todoAdd(entity, payload) {
  entity.todos.push({ text: payload, done: false })
}
```

#### `api`

Access to store operations:

```javascript
dataLoad(entity, userId, api) {
  // Read other entities, as the previous event left them
  const user = api.getEntity("user")
  const allEntities = api.getEntities()
  const todoLists = api.getEntities("TodoList")

  // Queue another event
  api.notify(`#${entity.id}:dataFetch`, { userId, name: user.name })

  // Read and replace types at runtime (advanced)
  const typeDef = api.getType("TodoList")
  const allTypes = api.getTypes()
  api.setType("Counter", { /* new behavior */ })
}
```

### API Methods

#### `api.getEntities(typeName?)`

Returns entities from current state (read-only):

```javascript
// Full entities map (keyed by id)
const allEntities = api.getEntities()
const workTodos = allEntities.workTodos

// Filter by entity type (array)
const todoLists = api.getEntities("TodoList")
```

#### `api.getEntity(id)`

Get a specific entity (read-only):

```javascript
const user = api.getEntity("user")
const userId = user.id
```

#### `api.select(selector)`

Run a selector against the current state:

```javascript
const activeFilter = (state) => state.toolbar.activeFilter
const filter = api.select(activeFilter)
```

#### `api.notify(eventType, payload)`

Trigger another event (queued with current event):

```javascript
signIn(entity, user, api) {
  entity.user = user
  api.notify("sessionChange", user)
  api.notify("#analytics:analyticsTrack", { name: "sign_in" })
}
```

#### `api.dispatch(action)`

Redux-style dispatch (less common, use `notify` instead):

```javascript
api.dispatch({ type: "customEvent", payload })
```

#### `api.getTypes()`

Get all type definitions (read-only):

```javascript
const types = api.getTypes()
const todoListType = types.TodoList
```

#### `api.getType(typeName)`

Get a specific type definition:

```javascript
const type = api.getType("TodoList")
```

#### `api.setType(typeName, newType)`

Change a type's behavior at runtime (advanced):

```javascript
routeLoadSuccess(entity, { module }, api) {
  api.setType("AdminPage", module.AdminPage)
}
```

Entities already of a type being added get their `create` then; replacing a type notifies subscribers.

## Built-in Events

### `create`

Triggered when an entity is added via the `add` event. **Visible only to the created entity** (not broadcast):

```javascript
const types = {
  TodoList: {
    create(entity) {
      // Initialize new list
      entity.createdAt = Date.now()
      entity.todos ??= []
    },
  },
}

store.notify("add", { id: "work", type: "TodoList", todos: [] })
// create handler fires only for "work" entity
```

### `destroy`

Triggered when an entity is removed via the `remove` event. **Visible only to the destroyed entity** (not broadcast):

```javascript
const types = {
  File: {
    destroy(entity, payload, api) {
      // Cleanup
      console.log(`Destroying file: ${entity.id}`)
      // Save to database, close connections, etc.
    },
  },
}

store.notify("remove", "tempFile")
// destroy handler fires only for "tempFile" entity
```

### `add`

Built-in event to add a new entity:

```javascript
store.notify("add", {
  id: "newList",
  type: "TodoList",
  todos: [],
  priority: "high",
})

// Triggers: create event for newList
// Result: newList entity appears in state
```

### `remove`

Built-in event to remove an entity, given its id:

```javascript
store.notify("remove", "workTodos")

// Triggers: destroy event for workTodos
// Result: workTodos entity removed from state
```

### `patch` and `replace`

Change an entity that is already standing, without `create` or `destroy`: it never stopped standing. `patch` touches only what it names; `replace` installs the whole entity, so anything it doesn't name is gone:

```javascript
store.notify("patch", { id: "counter1", value: 10 })
store.notify("replace", { id: "counter1", type: "Counter", value: 10 })
```

A field set to `undefined` is set to nothing in either, rather than left alone. Naming a different `type` moves the entity onto that type's handlers.

### `update`

The frame tick, which the engine sends with the elapsed time. Not sent to entities while the world is paused.

### `pause` and `resume`

`pause` stops the store handing out `update` events, and `resume` starts it again. Input, custom events and rendering keep flowing, which is what lets a pause menu resume the game:

```javascript
store.notify("pause")
store.notify("update") // reaches no one

store.notify("resume")
store.notify("update") // updates as usual
```

Entities that move by integrating a delta time need to know nothing about pausing: their `update` is simply not called. An entity with `updatesWhilePaused: true`, such as an overlay, keeps updating. `reset()` clears the pause. Types that handle `pause` and `resume` still hear them, so one event can halt the world and record why.

### `stateChange`

Broadcast by [`fsm()`](#fsm-states) when a handler has moved an entity to another state. The payload names the entity, since every entity hears it:

```javascript
const types = {
  Logger: {
    stateChange(entity, { entityId, from, to }) {
      console.log(`${entityId}: ${from} → ${to}`)
    },
  },
}
```

## `fsm(states)`

Turns a type into a finite state machine. See [State Machines](/advanced/state-machines).

```javascript
import { fsm } from "@inglorious/store/fsm"

const types = {
  Door: [
    { knock: (entity) => entity.knocks++ },
    fsm({
      closed: { open: (entity) => (entity.state = "open") },
      open: { close: (entity) => (entity.state = "closed") },
    }),
  ],
}
```

- `states`: each state's handlers, by state name. A state's handler replaces the type's handler for the same event.
- The entity's `state` field says which state is in charge, `"default"` when it has none. Handlers move the entity by assigning it.
- Returns a behavior (a decorator) to put in a type's array after the behaviors it falls back to.
- Broadcasts [`stateChange`](#statechange) whenever the state actually changes.

## `scenes(scenesByState)`

Puts each state's entities up and takes the previous state's down. See [Scenes](/advanced/state-machines#scenes).

```javascript
import { scenes } from "@inglorious/store/scenes"

scenes({
  account: () => [{ id: "accountForm", type: "AccountForm" }],
  billing: (wizard) => [{ id: "billingForm", type: "BillingForm" }],
})
```

- `scenesByState`: for each state, a function of the entity running the machine that returns the entities to have standing, each with an `id`.
- Entities only the new state has are added, entities only the old one had are removed, and entities both have are patched with whatever changed.
- Handles `create` and the entity's own `stateChange`, so pair it with `fsm()`.

## `handleRequest(eventName, handlers, options?)`

The helper for async work whose progress the entity shows. Prefer it to `handleAsync`, which it is built on:

```typescript
import { handleRequest } from "@inglorious/store/async"

const types = {
  JobList: {
    ...handleRequest("search", {
      run: (query) => searchJobs(query),
      success(entity, jobs) {
        entity.jobs = jobs
      },
    }),
  },
}
```

- `entity.status` is `"loading"` from the start, then `"success"` or `"error"`.
- `entity.error` is cleared when a call starts and set when it fails, to the error's message, or to what `toError` makes of it.
- `error` receives that value after it is set, and can change what the entity shows.
- Only the latest call counts: the answer of a call a newer one replaced is dropped, success or failure.

Options:

```typescript
handleRequest("save", handlers, {
  status: "saveStatus", // the status field, default "status"
  error: "saveError", // the error field, default "error"
  toError: (error) => errorKey(error), // what to store, default the message
  isLatestOnly: false, // let every call count, default true
  scope: "entity", // where the events go, as in handleAsync
})
```

`withDebounce(300, ["search"])` from `@inglorious/web` debounces the event that starts a request. The generated events, their `callId`s, the TypeScript inference and `optimistic` are those of `handleAsync`, below. `RequestStatus` types the status field.

## `handleAsync(eventName, handlers, options?)`

The lower level of `handleRequest`: lifecycle events with no status or error kept, and every call's answer let through. Use it for async work the entity doesn't show, such as saving in the background or a call whose failure is only logged:

```typescript
import { handleAsync } from "@inglorious/store/async"

const types = {
  TodoList: {
    ...handleAsync("todosFetch", {
      // run receives the payload, not the entity; what it returns goes to success
      async run(userId) {
        const response = await fetch(`/api/users/${userId}/todos`)
        return response.json()
      },
      start(entity) {
        entity.isLoading = true
      },
      success(entity, todos) {
        entity.todos = todos
        entity.isLoading = false
      },
      error(entity, error) {
        entity.error = error
        entity.isLoading = false
      },
    }),
  },
}

store.notify("todosFetch", userId)
```

Think of the flow like a newspaper article:

- `start` writes the headline and sets the scene
- `run` gathers the reporting
- `success` publishes the story
- `error` prints the correction
- `finally` archives the notes

Generated events:

- `todosFetch` - Trigger the async operation
- `todosFetchStart` - Start handler fires (only when `start` is given)
- `todosFetchRun` - The async function runs
- `todosFetchSuccess` - Success handler fires
- `todosFetchError` - Error handler fires
- `todosFetchFinally` - Always fires (optional)

Every event of one call carries its `callId`: `Start` and `Run` get `{ payload, callId }`, `Success` `{ result, callId }`, `Error` `{ error, callId }` and `Finally` `{ callId }`. The handlers you pass still receive the payload, result or error alone.

### TypeScript

`handleAsync` names and types each generated event. With the `satisfies` shorthand, the handlers get the entity and the app's api from the type, and `success` gets the result of `run`:

```typescript
export const TodoList = {
  ...handleAsync("todosFetch", {
    run: (userId: string) => fetchTodos(userId),
    success(entity, todos, api) {
      entity.todos = todos
    },
  }),
} satisfies EntityType<TodoListEntity, AppApi>

TodoList.todosFetchSuccess // typed; a misspelled event is an error
```

To declare a type with a `type` alias, `AsyncEvents` lists the generated events in one go: the event name, then the entity, the payload, the result and the api:

```typescript
import { type AsyncEvents, handleAsync } from "@inglorious/store/async"

type TodoListType = {
  render: (entity: TodoListEntity, api: AppApi) => TemplateResult
} & AsyncEvents<"todosFetch", TodoListEntity, string, Todo[], AppApi>
```

`optimistic` keeps the events' names and types. Explicit type arguments, `handleAsync<TodoListEntity, string, Todo[]>(...)`, still work, but the event names are then plain strings.

### Optimistic Updates

For optimistic UI state, wrap the generated behavior with `optimistic`.
This helper lives at `@inglorious/store/optimistic`, so only users who need it import it:

```typescript
import { handleAsync } from "@inglorious/store/async"
import { optimistic } from "@inglorious/store/optimistic"

const TodoList = {
  ...optimistic(
    handleAsync("saveTodo", {
      async run(payload) {
        const res = await fetch("/api/todos", {
          method: "POST",
          body: JSON.stringify(payload),
        })
        if (!res.ok) throw new Error("Failed")
        return res.json()
      },
      success(entity, todo) {
        entity.todos = entity.todos.map((item) =>
          item.id === todo.tempId ? todo : item,
        )
      },
    }),
    (entity, payload) => ({
      todos: [
        ...entity.todos,
        {
          id: payload.tempId,
          title: payload.title,
          completed: payload.completed,
          pending: true,
        },
      ],
    }),
  ),
}
```

Each call keeps its own snapshot, so calls can overlap. Pass `{ rollback(entity, payload, api) }` as the third argument to undo a failed call's change yourself, such as removing the temporary item it added to a list, in place of restoring the snapshot.

### Options

```typescript
handleAsync(
  "todosFetch",
  {/* handlers */},
  {
    scope: "entity", // "entity" | "type" | "global"
    // "entity": #entityId:todosFetchSuccess
    // "type": TodoList:todosFetchSuccess
    // "global": todosFetchSuccess
  },
)
```

## `withStorage(fields, options?)`

Keeps some of an entity's fields in storage, as a byproduct: the entity stays the one source of truth, and nothing else reads storage. The fields come back when the entity is created, before the type's own `create` (whose `??=` defaults then keep them), and are written back after any handler that changes them.

```javascript
import { withStorage } from "@inglorious/store/storage"

const types = {
  Settings: [Settings, withStorage(["theme", "volume"], { key: "my-app" })],
  Draft: [Draft, withStorage(["text"], { storage: () => sessionStorage })],
}
```

- Put it last in the type's array: it saves after the handlers before it.
- `key`: where the fields go, a string or a function of the entity. Defaults to the entity's id.
- `storage`: a function giving the storage, `localStorage` by default. Any Web Storage works, or anything with the same `getItem` and `setItem`. A function giving nothing means nothing is kept.
- Storage that is missing, full or refusing, as in a private window, only means nothing is kept.

### Storages that answer later

A storage whose `getItem` returns a promise works too, such as Capacitor Preferences through [`createNativeStorage`](https://inglorious.dev/web/featured/storage). The entity then starts with its defaults. When the storage answers, `#<id>:storageRestore` brings the stored fields back, and nothing is written before that. A type's own `storageRestore(entity, restored, api)` runs after, to announce what came back. Several `withStorage` on one type, such as one for Preferences and one for `sessionStorage`, each restore their own fields, and the type hears each:

```javascript
const Session = [
  {
    create(entity) {
      entity.user ??= null
    },
    storageRestore(entity, restored, api) {
      api.notify("sessionChange", { user: entity.user })
    },
  },
  withStorage(["user"], { storage: () => preferences }),
]
```

## `compute(fn, selectors)`

Create memoized derived state:

```javascript
import { compute } from "@inglorious/store"

const selectTotal = compute(
  (work, personal) => work.length + personal.length,
  [(state) => state.workTodos.todos, (state) => state.personalTodos.todos],
)

// Works with selectors
const total = useSelector(selectTotal)
```

## `createSelector(inputSelectors, resultFn)`

Redux-compatible selector (alias for `compute`):

```javascript
import { createSelector } from "@inglorious/store"

const selectTotalTodos = createSelector(
  [(state) => state.workTodos.todos, (state) => state.personalTodos.todos],
  (work, personal) => work.length + personal.length,
)

const total = useSelector(selectTotalTodos)
```

## Notify vs Dispatch

Both work, but `notify()` is the preferred API:

```javascript
// Preferred: cleaner and more explicit
store.notify("todoAdd", text)

// Still works: Redux-compatible
store.dispatch({ type: "todoAdd", payload: text })
```

## React Integration

Inglorious Store works with `react-redux`:

```javascript
import { Provider, useSelector, useDispatch } from "react-redux"
import { createStore } from "@inglorious/store"

const store = createStore({ types, entities })

function App() {
  return (
    <Provider store={store}>
      <TodoList />
    </Provider>
  )
}

function TodoList() {
  const todos = useSelector((state) => state.workTodos.todos)
  const dispatch = useDispatch()

  return (
    <button onClick={() => dispatch({ type: "todoAdd", payload: "..." })}>
      Add
    </button>
  )
}
```

For a better React experience, use `@inglorious/react-store`:

```javascript
import { createReactStore } from "@inglorious/react-store"

const { Provider, useSelector, useNotify } = createReactStore(store)

function TodoList() {
  const todos = useSelector((state) => state.workTodos.todos)
  const notify = useNotify()

  return <button onClick={() => notify("todoAdd", "...")}>Add</button>
}
```

## Type Safety (TypeScript)

Describe your entities and state, declare each type's events and payloads with a `type` alias, and write the type against it: its handlers' parameters are inferred, and `createStore` checks each type against its entities, with no casts.

```typescript
import {
  type Api,
  type BaseEntity,
  createStore,
  type EntitiesState,
} from "@inglorious/store"

interface Todo {
  id: number
  text: string
  done: boolean
}

interface TodoListEntity extends BaseEntity {
  type: "TodoList"
  todos: Todo[]
}

interface TodoState extends EntitiesState<TodoListEntity> {
  workTodos: TodoListEntity
  personalTodos: TodoListEntity
}

type TodoApi = Api<TodoListEntity, TodoState>

// The events and their payloads. Use `type`: an interface does not fit `types`.
type TodoListType = {
  todoAdd: (entity: TodoListEntity, text: string) => void
  toggle: (entity: TodoListEntity, id: number) => void
}

const TodoList: TodoListType = {
  todoAdd(entity, text) {
    entity.todos.push({ id: Date.now(), text, done: false })
  },
  toggle(entity, id) {
    const todo = entity.todos.find((todo) => todo.id === id)
    if (todo) todo.done = !todo.done
  },
}

const store = createStore<TodoListEntity, TodoState>({
  types: { TodoList },
  entities: {
    workTodos: { type: "TodoList", todos: [] },
    personalTodos: { type: "TodoList", todos: [] },
  },
})
```

- A misspelled or missing handler is an error, and so is a wrong payload: `TodoList.todoAdd(todos, 42)`.
- As a shorthand, write `const TodoList = { ... } satisfies EntityType<TodoListEntity, TodoApi>`: it infers the entity and the api, but neither lists the events nor types payloads you do not annotate.
- Every entity field is declared: `BaseEntity` holds only `type`, `id` and `updatesWhilePaused`, so a misspelled field is an error.
- `api.getEntity("workTodos")` gives a `TodoListEntity`; an unknown id gives the union.
- A name no entity has, such as a page, takes any type. A type can be an array of behaviors: `Live: [Chart, withRealtime]`.
- An entity drawn by a library type extends its entity interface: `interface AppRouterEntity extends RouterEntity { type: "Router" }`.
- `trigger(entity, TodoList.todoAdd, "Write docs")` from `@inglorious/store/test.js` checks the payload and returns the updated entity.
- `Api<TodoListEntity, TodoState, EventsOf<TodoListType>>` checks what `notify` sends: the event's name, after any target (`` `#${entity.id}:todoAdd` ``), and its payload. The store's own events are always allowed. `createStore` takes the same third type argument.
- `defineType<TodoListEntity, TodoApi>()({ ... })` checks each member by its name, so a template's sub-renderers can take props: `render(props, api)` takes the entity as its props, a sub-renderer `renderX(props, ownProps, api)` keeps the types it declares, and the rest are handlers.

## RTK Migration Utilities

Inglorious Store provides utilities to help migrate from Redux Toolkit:

### `convertAsyncThunk(eventName, asyncFn, options?)`

```typescript
import { convertAsyncThunk } from "@inglorious/store/migration/rtk.js"

const handlers = convertAsyncThunk("todosFetch", fetchTodosAsync, {
  onPending: (entity) => (entity.loading = true),
  onRejected: (entity, error) => (entity.error = error),
  onFulfilled: (entity, data) => (entity.todos = data),
})

const types = {
  TodoList: { ...handlers },
}
```

### `convertSlice(slice, options?)`

```typescript
import { convertSlice } from "@inglorious/store/migration/rtk.js"

const TodoList = convertSlice(todosSlice, {
  asyncThunks: {
    fetchTodos: {
      payloadCreator: fetchTodos.payloadCreator,
      onFulfilled: (entity, todos) => (entity.items = todos),
    },
  },
})

const types = { TodoList }
```

The slice's initial state is applied in `create`, and its reducers become handlers under their own names.

### `createRTKCompatDispatch(api, entityId)`

```typescript
import { createRTKCompatDispatch } from "@inglorious/store/migration/rtk.js"

const dispatch = createRTKCompatDispatch(api, "todos")
dispatch({ type: "todos/addTodo", payload: "Buy milk" })
```

For more details, see [Migrating from Redux & RTK](/advanced/migration).
