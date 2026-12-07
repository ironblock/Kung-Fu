import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const FLASH_RISE_SECONDS = 0.1;
const FLASH_FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon on `manager`. Each period begins with a flash:
 * intensity rises linearly from 0 to the strength in 0.1 s, falls back to 0
 * over the next 0.1 s, and stays at 0 for the rest of the period.
 *
 * The beacon keeps its own clock, starting at 0 when this function is called,
 * so changing the strength never shifts the rhythm. The returned function sets
 * the strength (0 < strength <= 1, initially 1); the new value shows at the
 * next manager update.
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
        const phase = elapsedSeconds % periodSeconds;

        let level = 0;
        if (phase < FLASH_RISE_SECONDS) {
            level = phase / FLASH_RISE_SECONDS;
        } else if (phase < FLASH_RISE_SECONDS + FLASH_FALL_SECONDS) {
            level = 1 - (phase - FLASH_RISE_SECONDS) / FLASH_FALL_SECONDS;
        }

        lamp.intensity = strength * level;
    });

    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
