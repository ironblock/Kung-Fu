import {
  addAnimationTask,
  createAnimationTask,
  type AnimationManager,
} from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;
const FLASH_SECONDS = RISE_SECONDS + FALL_SECONDS;

/**
 * Starts a repeating warning flash on `lamp`, driven by an animation task
 * added to `manager`. Each period begins with a flash: intensity rises
 * linearly to the peak in 0.1 s, falls back to 0 in 0.1 s, then stays at 0
 * for the rest of the period.
 *
 * Returns a setter for the peak strength (in (0, 1]; initially 1). A new
 * value takes effect at the next manager update without changing the timing.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number,
): (strength: number) => void {
  let strength = 1;
  // Seconds elapsed since the beacon started. Each beacon keeps its own
  // clock, so several beacons can share one manager without interfering.
  let elapsed = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    elapsed += deltaMs / 1000;
    const phase = elapsed % periodSeconds;

    let shape = 0;
    if (phase < RISE_SECONDS) {
      shape = phase / RISE_SECONDS;
    } else if (phase < FLASH_SECONDS) {
      shape = 1 - (phase - RISE_SECONDS) / FALL_SECONDS;
    }

    lamp.intensity = strength * shape;
  });
  task.active = true;
  addAnimationTask(manager, task);

  return (value: number) => {
    strength = value;
  };
}
