import type { GameApi } from "@inglorious/engine"
import type { ParticlesEntity } from "@inglorious/engine/behaviors/particles.js"

/** Draws every particle of a particles entity, fading as it ages. */
export function renderParticles(
  entity: ParticlesEntity,
  ctx: CanvasRenderingContext2D,
  api: GameApi,
): void
