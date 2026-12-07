import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * the lamp rises linearly from 0 to the strength in 0.1 s, falls back to 0
 * over the next 0.1 s, and stays at 0 for the rest of the period.
 *
 * The returned function sets the flash strength (0 < s <= 1, initially 1).
 * A new strength takes effect at the next update and does not change the
 * timing of the rhythm.
 *
 * The beacon uses its own clock, advanced by each update's delta, so several
 * beacons can share one manager and each keeps its own rhythm.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    let strength = 1;
    let elapsedSeconds = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedSeconds += deltaMs / 1000;

        // Position within the current period, in seconds.
        const phase = elapsedSeconds - Math.floor(elapsedSeconds / periodSeconds) * periodSeconds;

        let level = 0;
        if (phase < RISE_SECONDS) {
            level = phase / RISE_SECONDS;
        } else if (phase < RISE_SECONDS + FALL_SECONDS) {
            level = (RISE_SECONDS + FALL_SECONDS - phase) / FALL_SECONDS;
        }

        lamp.intensity = level * strength;
    });

    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
