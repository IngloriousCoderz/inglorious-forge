import { v } from "@inglorious/utils/v.js"
import {
  magnitude,
  multiply,
  setMagnitude,
  sum,
  zero,
} from "@inglorious/utils/vector.js"

import { seekSteering } from "./seek.js"

export const DEFAULT_LOOKAHEAD = 100
export const DEFAULT_AVOID_DISTANCE = 50

const ORIGIN = 0
const X = 0
const Z = 2
const INWARD = 1
const NO_HIT = Infinity

/**
 * Keeps the entity inside a `[width, depth]` arena (the game's `size`), after
 * *AI for Games*, "Obstacle and Wall Avoidance": a ray `lookahead` long is cast
 * along the velocity and, if it leaves the arena, the entity seeks a point
 * `avoidDistance` inside the wall from where the ray hits it. `null` when the
 * way ahead is clear, or the entity is still.
 *
 * The book casts the ray through a collision detector, for walls of any shape;
 * the engine has no ray casting yet, so this handles the arena's four walls,
 * the case every game has. One ray can still graze a wall it runs along or
 * clip a corner (the book's answer is whiskers: more, shorter rays); blended
 * with other behaviors that is rarely seen.
 *
 * Rejected: SWARM's "soft walls", a push growing near each edge, which only
 * reacts once the entity is close; looking ahead turns it before it gets there.
 */
export function avoidWallsSteering(
  entity,
  [width, depth],
  {
    lookahead = DEFAULT_LOOKAHEAD,
    avoidDistance = DEFAULT_AVOID_DISTANCE,
  } = {},
) {
  const velocity = entity.velocity ?? zero()

  if (!magnitude(velocity)) {
    return null
  }

  const ray = setMagnitude(velocity, lookahead)
  const hit = castInside(entity.position, ray, width, depth)

  if (!hit) {
    return null
  }

  const position = sum(
    entity.position,
    multiply(ray, hit.time),
    multiply(hit.normal, avoidDistance),
  )

  return seekSteering(entity, { position })
}

// Where a ray from inside the arena first crosses one of its walls, as a
// fraction of the ray, and that wall's inward normal; `null` if it doesn't.
function castInside(position, ray, width, depth) {
  const x = crossing(position[X], ray[X], width)
  const z = crossing(position[Z], ray[Z], depth)

  const time = Math.min(x.time, z.time)
  if (time === NO_HIT) {
    return null
  }

  const normal =
    x.time <= z.time ? v(x.normal, ORIGIN, ORIGIN) : v(ORIGIN, ORIGIN, z.normal)
  return { time, normal }
}

function crossing(start, step, size) {
  const end = start + step

  if (end < ORIGIN) {
    return { time: Math.max((ORIGIN - start) / step, ORIGIN), normal: INWARD }
  }
  if (end > size) {
    return { time: Math.max((size - start) / step, ORIGIN), normal: -INWARD }
  }
  return { time: NO_HIT, normal: ORIGIN }
}
