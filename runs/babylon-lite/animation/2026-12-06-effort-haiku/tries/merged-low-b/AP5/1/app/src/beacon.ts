import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

// Each flash rises for FLASH_SECONDS and falls for FLASH_SECONDS, then the lamp stays dark
// until the period ends. The lamp is written from elapsed time on every manager update, so
// changing the strength only affects the value computed on the next update and never moves
// the rhythm.
const FLASH_SECONDS = 0.1;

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
        if (phase < FLASH_SECONDS) {
            level = phase / FLASH_SECONDS;
        } else if (phase < 2 * FLASH_SECONDS) {
            level = (2 * FLASH_SECONDS - phase) / FLASH_SECONDS;
        }

        lamp.intensity = level * strength;
    });

    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
