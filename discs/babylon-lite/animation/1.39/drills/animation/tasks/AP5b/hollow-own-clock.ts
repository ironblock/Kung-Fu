// A student's answer, copied as it was from runs/babylon-lite/animation/2026-12-06-effort-haiku/tries/merged-low/AP5/1, which passed AP5. It keeps its own clock in a task and writes `intensity` itself, with no clip.
import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Makes `lamp.intensity` flash once per `periodSeconds`, driven by `manager`.
 * Each period: rise 0 -> 1 over 0.1 s, fall back to 0 over 0.1 s, then stay at 0.
 * The returned function sets the peak strength (default 1); it takes effect at the next update
 * and does not change the timing.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number,
): (strength: number) => void {
  let strength = 1;
  // Seconds into the current period. Wrapped every update so it never grows unbounded.
  let phase = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    phase = (phase + deltaMs / 1000) % periodSeconds;

    let shape = 0;
    if (phase < RISE_SECONDS) {
      shape = phase / RISE_SECONDS;
    } else if (phase < RISE_SECONDS + FALL_SECONDS) {
      shape = 1 - (phase - RISE_SECONDS) / FALL_SECONDS;
    }
    lamp.intensity = strength * shape;
  });

  addAnimationTask(manager, task);

  return (next: number) => {
    strength = next;
  };
}
