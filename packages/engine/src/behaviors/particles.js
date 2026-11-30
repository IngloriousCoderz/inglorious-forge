import {
  addTo,
  createPool,
  removeFrom,
} from "@inglorious/utils/data-structures/pool.js"
import { random } from "@inglorious/utils/math/rng.js"
import { v } from "@inglorious/utils/v.js"

const DEFAULT_ID = "particles"
const DEFAULT_CAPACITY = 1024
const PARTICLES_TYPE = "Particles"
const SINGLE = 1
const OPAQUE = 1
const WHOLE = 1
const NO_TIME = 0
const NOTHING = 0
const NOT_FOUND = -1
const FIRST = 0
const AXIS_X = 0
const AXIS_Y = 1
const AXIS_Z = 2

/**
 * What each particle holds: where it is, how it moves, how long it lives and how it
 * looks. One typed array per property, so a frame walks a few arrays instead of
 * thousands of entities. `tint` is the index of the particle's colour in the entity's
 * `tints`.
 */
const SCHEMA = {
  x: Float64Array,
  y: Float64Array,
  z: Float64Array,
  vx: Float64Array,
  vy: Float64Array,
  vz: Float64Array,
  ax: Float64Array,
  ay: Float64Array,
  az: Float64Array,
  age: Float64Array,
  life: Float64Array,
  opacity: Float64Array,
  tint: Uint16Array,
}

/**
 * An entity holding a crowd of particles: debris, sparks, smoke. The particles are not
 * entities of their own but a pool (`@inglorious/utils/data-structures/pool.js`) in
 * `entity.particles`, read as `entity.particles.x[i]` for `i` up to
 * `entity.particles.count`.
 *
 * What every particle shares -- `image`, `size`, `layer` -- is said once, on the
 * entity. A burst says where its particles start, how they move, how long they last
 * and their colour. A different look is a different particles entity, with its own id.
 *
 * @example
 * ```js
 * types: { Particles: [{ render: renderParticles }, particles()] },
 * entities: {
 *   debris: createParticles({
 *     id: "debris",
 *     size: v(8, 8, 0),
 *     layer: 0.5,
 *     image: { id: "particle", imageSize: [8, 8] },
 *   }),
 * }
 * ```
 *
 * @param {Object} [options]
 * @param {string} [options.id="particles"] - Where bursts are sent.
 * @param {number} [options.capacity=1024] - The most particles alive at once: a burst
 *   past it emits only those that fit.
 * @returns {Object} The entity, of type `Particles` unless `type` says otherwise. Any
 *   other option (`image`, `size`, `layer`...) is kept on it for the renderer.
 */
export function createParticles({
  id = DEFAULT_ID,
  capacity = DEFAULT_CAPACITY,
  ...rest
} = {}) {
  return {
    id,
    type: PARTICLES_TYPE,
    position: v(NOTHING, NOTHING, NOTHING),
    particles: createPool(capacity, SCHEMA),
    tints: [],
    ...rest,
  }
}

/**
 * The behaviour of a particles entity: each particle drifts under its acceleration and
 * fades out over its lifetime, then leaves the pool; a `particlesBurst` event adds new
 * ones (see `emitBurst`).
 *
 * Pair it with `renderParticles` from `@inglorious/renderer-2d/particles.js`.
 */
export function particles() {
  return {
    update(entity, dt) {
      const pool = entity.particles

      // From last to first: a removed particle's place is taken by the last one,
      // which has already moved this frame.
      for (let index = pool.count - SINGLE; index >= FIRST; index--) {
        pool.age[index] += dt
        if (pool.age[index] >= pool.life[index]) {
          removeFrom(pool, index)
          continue
        }

        pool.vx[index] += pool.ax[index] * dt
        pool.vy[index] += pool.ay[index] * dt
        pool.vz[index] += pool.az[index] * dt
        pool.x[index] += pool.vx[index] * dt
        pool.y[index] += pool.vy[index] * dt
        pool.z[index] += pool.vz[index] * dt
      }
    },

    particlesBurst(entity, params) {
      burst(entity, params)
    },
  }
}

/**
 * Sends a burst of particles to a particles entity.
 *
 * Each particle picks its own lifetime, its own acceleration and its own place in the
 * emission box, so one call reads as a burst rather than a grid.
 *
 * `acceleration` is a pair of vectors, and each particle's acceleration is drawn per
 * axis between them: the low end is where a component starts, the high end where it
 * can reach. `spread` is the half-extent of the box particles are emitted in, so
 * `[5, 5, 0]` emits within five of the position on each axis.
 *
 * @example
 * ```js
 * // Debris falling away from something that was hit.
 * emitBurst(api, {
 *   into: "debris",
 *   count: 64,
 *   position: v(100, 100, 0),
 *   lifetime: [0.5, 1],
 *   tint: "rgb(99, 155, 255)",
 *   acceleration: [v(-15, -80, 0), v(15, 0, 0)],
 *   spread: v(5, 5, 0),
 * })
 * ```
 *
 * @param {Object} api
 * @param {Object} params - `into` is the id of the particles entity ("particles"); the
 *   rest is as for `burst`.
 */
export function emitBurst(api, { into = DEFAULT_ID, ...params }) {
  api.notify(`#${into}:particlesBurst`, params)
}

/**
 * Adds a burst's particles to the pool, as many as fit: what `particlesBurst` does,
 * for whoever holds the entity already.
 *
 * @param {Object} entity - A particles entity, from `createParticles`.
 * @param {Object} params
 * @param {number} [params.count=1]
 * @param {number[]} [params.position] - Where the burst is centred.
 * @param {number[]} [params.spread] - The half-extent of the box particles start in.
 * @param {number[]} [params.velocity] - Every particle's starting velocity (at rest).
 * @param {number[][]} [params.acceleration] - Low and high ends, drawn per axis.
 * @param {number[]} [params.lifetime=[1, 1]] - The shortest and longest life, in seconds.
 * @param {number} [params.opacity=1] - How opaque particles start.
 * @param {string} [params.tint] - Their colour.
 */
export function burst(entity, params) {
  const {
    count = SINGLE,
    lifetime = [WHOLE, WHOLE],
    acceleration,
    spread,
    velocity,
    opacity = OPAQUE,
    tint,
    position,
  } = params
  const pool = entity.particles
  const [x = NOTHING, y = NOTHING, z = NOTHING] = position ?? []
  const [spreadX = NOTHING, spreadY = NOTHING, spreadZ = NOTHING] = spread ?? []
  const [vx = NOTHING, vy = NOTHING, vz = NOTHING] = velocity ?? []
  const [low = [], high = []] = acceleration ?? []
  const tintIndex = tintOf(entity, tint)

  for (let emitted = 0; emitted < count; emitted++) {
    const index = addTo(pool)
    if (index === NOT_FOUND) return

    pool.x[index] = x + random(-spreadX, spreadX)
    pool.y[index] = y + random(-spreadY, spreadY)
    pool.z[index] = z + random(-spreadZ, spreadZ)
    pool.vx[index] = vx
    pool.vy[index] = vy
    pool.vz[index] = vz
    pool.ax[index] = between(low, high, AXIS_X)
    pool.ay[index] = between(low, high, AXIS_Y)
    pool.az[index] = between(low, high, AXIS_Z)
    pool.age[index] = NO_TIME
    pool.life[index] = random(...lifetime)
    pool.opacity[index] = opacity
    pool.tint[index] = tintIndex
  }
}

/**
 * How opaque a particle is now: it fades from the opacity it was emitted at to nothing
 * over its lifetime.
 * @param {Object} pool - `entity.particles`.
 * @param {number} index
 * @returns {number}
 */
export function particleOpacity(pool, index) {
  return pool.opacity[index] * (WHOLE - pool.age[index] / pool.life[index])
}

function between(low, high, axis) {
  return random(low[axis] ?? NOTHING, high[axis] ?? NOTHING)
}

/** Where a colour sits in the entity's `tints`, added the first time it is used. */
function tintOf(entity, tint) {
  const found = entity.tints.indexOf(tint)
  if (found !== NOT_FOUND) return found
  entity.tints.push(tint)
  return entity.tints.length - SINGLE
}
