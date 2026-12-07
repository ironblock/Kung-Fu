import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Length of each rise and of each fall, in seconds.
const RAMP_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * `lamp.intensity` rises from 0 to the current strength over 0.1 s, falls back
 * to 0 over the next 0.1 s, and stays at 0 for the rest of the period.
 *
 * Returns a setter for the flash strength (in (0, 1], initially 1). A new
 * strength takes effect on the next update and does not change the rhythm.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number,
): (strength: number) => void {
  let strength = 1;
  // Time within the current period, in seconds, always in [0, periodSeconds).
  let phase = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    phase = (phase + deltaMs / 1000) % periodSeconds;

    let shape = 0;
    if (phase < RAMP_SECONDS) {
      shape = phase / RAMP_SECONDS;
    } else if (phase < 2 * RAMP_SECONDS) {
      shape = 1 - (phase - RAMP_SECONDS) / RAMP_SECONDS;
    }

    lamp.intensity = strength * shape;
  });

  addAnimationTask(manager, task);

  return (newStrength: number) => {
    strength = newStrength;
  };
}
