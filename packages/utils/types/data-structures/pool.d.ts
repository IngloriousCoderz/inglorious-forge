/** A typed array constructor, such as `Float64Array` or `Uint8Array`. */
export type TypedArrayConstructor =
  | Int8ArrayConstructor
  | Uint8ArrayConstructor
  | Uint8ClampedArrayConstructor
  | Int16ArrayConstructor
  | Uint16ArrayConstructor
  | Int32ArrayConstructor
  | Uint32ArrayConstructor
  | Float32ArrayConstructor
  | Float64ArrayConstructor

/** A property taking `stride` slots per thing (1), each starting at `fill` (0). */
export interface PoolProperty {
  type: TypedArrayConstructor
  stride?: number
  fill?: number
}

export type PoolSchema = Record<string, TypedArrayConstructor | PoolProperty>

type ArrayOf<T> = T extends TypedArrayConstructor
  ? InstanceType<T>
  : T extends { type: infer C extends TypedArrayConstructor }
    ? InstanceType<C>
    : never

/** A crowd of things kept as one typed array per property. */
export type Pool<S extends PoolSchema = PoolSchema> = {
  count: number
  capacity: number
  layout: Record<keyof S, { stride: number; fill: number }>
} & { [K in keyof S]: ArrayOf<S[K]> }

/** A pool with room for `capacity` things, empty. */
export function createPool<S extends PoolSchema>(
  capacity: number,
  schema: S,
): Pool<S>

/** Adds a thing at the end, every property at its `fill`; -1 if the pool is full. */
export function addTo<S extends PoolSchema>(pool: Pool<S>): number

/** Takes a thing out, moving the last one into its place; returns the index the moved thing had. */
export function removeFrom<S extends PoolSchema>(
  pool: Pool<S>,
  index: number,
): number
