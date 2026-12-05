/**
 * Puts `playerId` in a plain-object (or missing) payload; leaves any other payload as it was.
 */
export function stampSender<P>(
  payload: P,
  playerId: string,
): P extends undefined
  ? { playerId: string }
  : P extends Record<string, unknown>
    ? P & { playerId: string }
    : P
