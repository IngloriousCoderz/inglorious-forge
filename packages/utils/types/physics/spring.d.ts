export interface SpringParams {
  position: number
  velocity: number
  acceleration: number
  stiffness: number
  damping: number
}

export interface SpringResult {
  position: number
  velocity: number
}

/** Advances a damped spring with rest position zero by `dt` seconds. */
export function applySpring(params: SpringParams, dt: number): SpringResult
