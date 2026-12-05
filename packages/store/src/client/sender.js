import { isObject } from "@inglorious/utils/data-structures/object.js"

/**
 * Puts who sent a multiplayer event in its payload, because handlers see only
 * the payload. The server stamps every event a client sends, overwriting any
 * `playerId` the client put there, and the client stamps its own events the same
 * way, so its store applies the same payload as everyone else's.
 *
 * Payloads that are not plain objects (a string, an array) are left as they are:
 * send an object, or none, to know the sender.
 *
 * @param {any} payload - The event's payload.
 * @param {string} playerId - The sender.
 * @returns {any} The payload with `playerId`, or as it was.
 */
export function stampSender(payload, playerId) {
  if (payload === undefined) return { playerId }
  if (isObject(payload)) return { ...payload, playerId }
  return payload
}
