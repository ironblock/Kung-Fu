import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** Time for the lamp to rise to the peak, and again to fall back to zero. */
const RAMP_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * the intensity rises to the peak in 0.1 s, falls to 0 in the next 0.1 s, and
 * stays at 0 for the rest of the period.
 *
 * The flash starts at once, driven by an animation task on `manager`, so the
 * caller must keep calling updateAnimationManager(manager, deltaMs) each frame.
 *
 * Returns a setter for the peak strength (more than 0, at most 1; initially 1).
 * A new strength takes effect at the next update and does not change the
 * rhythm, which depends only on elapsed time.
 *
 * Several beacons may share one manager; each gets its own task and clock.
 */
export function startBeacon(
  manager: AnimationManager,
  lamp: { intensity: number },
  periodSeconds: number
): (strength: number) => void {
  let strength = 1;
  let elapsedSeconds = 0;

  const task = createAnimationTask((_manager, deltaMs) => {
    // With a fixed step set, the manager uses that step and ignores deltaMs.
    const stepMs = manager.fixedDeltaMs > 0 ? manager.fixedDeltaMs : deltaMs;
    elapsedSeconds += stepMs / 1000;

    const phase = elapsedSeconds % periodSeconds;
    let intensity = 0;
    if (phase < RAMP_SECONDS) {
      intensity = (phase / RAMP_SECONDS) * strength;
    } else if (phase < 2 * RAMP_SECONDS) {
      intensity = ((2 * RAMP_SECONDS - phase) / RAMP_SECONDS) * strength;
    }
    lamp.intensity = intensity;
  });

  addAnimationTask(manager, task);

  return (next: number) => {
    strength = next;
  };
}
