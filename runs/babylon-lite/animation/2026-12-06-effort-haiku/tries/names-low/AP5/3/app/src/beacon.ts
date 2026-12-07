import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * intensity rises linearly from 0 to the current strength over 0.1 s, falls
 * back to 0 over the next 0.1 s, and stays at 0 for the rest of the period.
 *
 * Returns a setter for the flash strength (0 < strength <= 1, initially 1).
 * A new strength takes effect at the next manager update; it does not change
 * the timing of the flashes.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number
): (strength: number) => void {
    let strength = 1;
    let elapsed = 0; // seconds since the beacon started

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsed += deltaMs / 1000;

        const phase = elapsed % periodSeconds;
        let shape = 0;
        if (phase < RISE_SECONDS) {
            shape = phase / RISE_SECONDS;
        } else if (phase < RISE_SECONDS + FALL_SECONDS) {
            shape = 1 - (phase - RISE_SECONDS) / FALL_SECONDS;
        }

        lamp.intensity = strength * shape;
    });
    task.active = true;

    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
