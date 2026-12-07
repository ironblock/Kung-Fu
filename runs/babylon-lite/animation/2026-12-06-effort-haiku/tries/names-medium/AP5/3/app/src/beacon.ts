import {
  addAnimationTask,
  createAnimationTask,
  type AnimationManager,
} from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * `lamp.intensity` rises linearly from 0 to the current strength over 0.1 s,
 * falls back to 0 over the next 0.1 s, then stays at 0 until the period ends.
 *
 * Returns a setter for the flash strength (0 < strength <= 1, initially 1).
 * A new strength takes effect at the next manager update and does not
 * change the timing of the rhythm.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number,
): (strength: number) => void {
  let strength = 1;
  // Position within the current period, in seconds, in [0, periodSeconds).
  let phase = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    phase = (phase + deltaMs / 1000) % periodSeconds;

    let shape: number;
    if (phase < RISE_SECONDS) {
      shape = phase / RISE_SECONDS;
    } else if (phase < RISE_SECONDS + FALL_SECONDS) {
      shape = 1 - (phase - RISE_SECONDS) / FALL_SECONDS;
    } else {
      shape = 0;
    }

    lamp.intensity = shape * strength;
  });
  task.active = true;
  addAnimationTask(manager, task);

  return (next: number) => {
    strength = next;
  };
}
