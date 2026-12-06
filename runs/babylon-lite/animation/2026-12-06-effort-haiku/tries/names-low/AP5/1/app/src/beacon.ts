import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_MS = 100;
const FALL_MS = 100;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * intensity rises 0 -> strength over 0.1 s, falls back to 0 over the next 0.1 s,
 * then stays at 0 for the rest of the period.
 *
 * Returns a setter for the flash strength (0 < strength <= 1, initially 1).
 * The new strength applies from the next update and does not affect timing.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    const periodMs = periodSeconds * 1000;
    let strength = 1;
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        elapsedMs += deltaMs;
        const t = elapsedMs % periodMs;
        if (t < RISE_MS) {
            lamp.intensity = strength * (t / RISE_MS);
        } else if (t < RISE_MS + FALL_MS) {
            lamp.intensity = strength * (1 - (t - RISE_MS) / FALL_MS);
        } else {
            lamp.intensity = 0;
        }
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
