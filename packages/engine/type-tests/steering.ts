import type { Vector3 } from "@inglorious/utils/vector.js"

import type { Kinematic, SteeringOutput } from "../types"
import { alignmentSteering } from "../types/ai/movement/dynamic/alignment"
import { avoidWallsSteering } from "../types/ai/movement/dynamic/avoid-walls"
import { cohesionSteering } from "../types/ai/movement/dynamic/cohesion"
import { lookWhereYoureGoingSteering } from "../types/ai/movement/dynamic/look-where-youre-going"
import { seekSteering } from "../types/ai/movement/dynamic/seek"
import { separationSteering } from "../types/ai/movement/dynamic/separation"
import {
  blend,
  integrate,
  prioritize,
} from "../types/ai/movement/dynamic/steering"
import { wanderSteering } from "../types/ai/movement/dynamic/wander"

declare const position: Vector3
declare const rng: { randomBinomial(): number }

const boid: Kinematic = {
  position,
  velocity: position,
  maxSpeed: 200,
  maxAcceleration: 400,
}
const flock = [boid, boid]

const flocking = blend(boid, [
  [separationSteering(boid, flock, { threshold: 30 }), 2],
  [cohesionSteering(boid, flock), 1],
  [alignmentSteering(boid, flock, { timeToTarget: 0.5 }), 1],
  [wanderSteering(boid, { rng }), 0.5],
  [lookWhereYoureGoingSteering(boid), 1],
])
const steering: SteeringOutput | null = prioritize(
  [avoidWallsSteering(boid, [800, 600], { lookahead: 80 }), flocking],
  { epsilon: 1 },
)
Object.assign(boid, integrate(boid, steering, 1 / 60))
seekSteering(boid, { position })?.linear satisfies Vector3 | undefined

// @ts-expect-error the arena is width and depth
avoidWallsSteering(boid, 800)
