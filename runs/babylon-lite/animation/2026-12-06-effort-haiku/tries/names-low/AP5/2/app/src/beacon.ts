import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Each flash rises for RAMP_SECONDS, falls for RAMP_SECONDS, then stays dark
// until the period ends.
const RAMP_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`, driving `lamp.intensity`.
 * The manager must be advanced by the caller (updateAnimationManager) each frame.
 * Returns a setter for the peak strength (0 < strength <= 1); a new value takes
 * effect at the next update without changing the flash timing.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number
): (strength: number) => void {
    let strength = 1;
    // Position within the current period, in seconds. Wrapped each update so
    // it never grows large enough to lose precision.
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

    return (value: number) => {
        strength = value;
    };
}
