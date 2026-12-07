import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

// Brightness as a fraction of the peak, `phase` seconds into a period.
function flashFraction(phase: number): number {
    if (phase < RISE_SECONDS) {
        return phase / RISE_SECONDS;
    }
    if (phase < RISE_SECONDS + FALL_SECONDS) {
        return 1 - (phase - RISE_SECONDS) / FALL_SECONDS;
    }
    return 0;
}

/**
 * Flashes `lamp.intensity` once per period on `manager`, starting immediately.
 * Each period rises linearly to the peak in 0.1 s, falls back to 0 over the next
 * 0.1 s, and stays at 0 for the rest of the period. The caller must update
 * `manager` every frame; `deltaMs` is in milliseconds.
 *
 * Returns a setter for the peak strength, which starts at 1. A new strength shows
 * at the next update and does not shift the rhythm. Throws a RangeError if
 * `periodSeconds` is below 0.5 or the strength is outside (0, 1].
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    if (!(periodSeconds >= 0.5)) {
        throw new RangeError(`periodSeconds must be at least 0.5, got ${periodSeconds}`);
    }

    let strength = 1;
    let phase = 0; // seconds into the current period

    const task = createAnimationTask((_manager, deltaMs) => {
        const dt = deltaMs / 1000;
        if (Number.isFinite(dt) && dt > 0) {
            phase = (phase + dt) % periodSeconds;
        }
        lamp.intensity = strength * flashFraction(phase);
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (next: number) => {
        if (!(next > 0 && next <= 1)) {
            throw new RangeError(`flash strength must be more than 0 and at most 1, got ${next}`);
        }
        strength = next;
    };
}
