export const MOTION_FAST_MS = 180;
export const MOTION_BASE_MS = 380;
export const MOTION_SLOW_MS = 700;
export const MOTION_STAGGER_MS = 80;

export function staggerDelay(index: number, baseMs = 0): number {
  return baseMs + index * MOTION_STAGGER_MS;
}
