import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;
const FLASH_SECONDS = RISE_SECONDS + FALL_SECONDS;

/**
 * Makes `lamp.intensity` flash once per `periodSeconds`, driven by `manager`.
 *
 * Each period starts with a linear rise from 0 to the strength over 0.1 s,
 * a linear fall back to 0 over the next 0.1 s, then 0 for the rest of the period.
 *
 * Returns a setter for the flash strength (more than 0, at most 1; starts at 1).
 * A new strength takes effect at the next update. The rhythm is kept by the
 * beacon's own elapsed time, so changing the strength does not shift the flashes.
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
        if (phase < RISE_SECONDS) {
            level = phase / RISE_SECONDS;
        } else if (phase < FLASH_SECONDS) {
            level = (FLASH_SECONDS - phase) / FALL_SECONDS;
        }

        lamp.intensity = strength * level;
    });

    addAnimationTask(manager, task);

    return (next: number) => {
        if (!(next > 0 && next <= 1)) {
            throw new RangeError(`Beacon strength must be more than 0 and at most 1, got ${next}`);
        }
        strength = next;
    };
}
