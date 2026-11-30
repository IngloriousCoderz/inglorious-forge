import type { TypedArrayConstructor } from "./pool"

/** A typed array reused for the same name, length and type; its contents are whatever was left in it. */
export function scratch<
  T extends TypedArrayConstructor = Float64ArrayConstructor,
>(name: string, length: number, Type?: T): InstanceType<T>
