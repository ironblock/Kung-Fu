import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Makes `lamp.intensity` flash once per period on `manager`.
 * Each period: rise 0 -> strength over 0.1 s, fall back to 0 over 0.1 s,
 * then stay at 0 for the rest of the period.
 * The returned function sets the peak strength; it takes effect at the next update
 * and does not change the timing.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number,
): (strength: number) => void {
  let strength = 1;
  let elapsedSeconds = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    // Keep the clock within one period so precision does not degrade over time.
    elapsedSeconds = (elapsedSeconds + deltaMs / 1000) % periodSeconds;

    let shape = 0;
    if (elapsedSeconds < RISE_SECONDS) {
      shape = elapsedSeconds / RISE_SECONDS;
    } else if (elapsedSeconds < RISE_SECONDS + FALL_SECONDS) {
      shape = 1 - (elapsedSeconds - RISE_SECONDS) / FALL_SECONDS;
    }

    lamp.intensity = strength * shape;
  });

  task.active = true;
  addAnimationTask(manager, task);

  return (newStrength: number) => {
    strength = newStrength;
  };
}
