import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;
const FLASH_END_SECONDS = RISE_SECONDS + FALL_SECONDS;

// Brightness of a flash, from 0 to 1, at `phase` seconds into a period.
function flashShape(phase: number): number {
    if (phase < RISE_SECONDS) {
        return phase / RISE_SECONDS;
    }
    if (phase < FLASH_END_SECONDS) {
        return (FLASH_END_SECONDS - phase) / FALL_SECONDS;
    }
    return 0;
}

/**
 * Flashes `lamp.intensity` once per `periodSeconds`, starting now. Each period rises linearly
 * to the strength over 0.1 s, falls back to 0 over the next 0.1 s, and stays at 0 for the rest
 * of the period.
 *
 * The flashing is a task on `manager`, so it advances with the manager's updates.
 * The returned function sets the peak strength: more than 0 and at most 1, and 1 at first.
 * A new strength shows from the next update and does not change the rhythm.
 */
export function startBeacon(manager: AnimationManager, lamp: { intensity: number }, periodSeconds: number): (strength: number) => void {
    if (!Number.isFinite(periodSeconds) || periodSeconds < 0.5) {
        throw new RangeError(`periodSeconds must be at least 0.5, got ${periodSeconds}`);
    }

    let strength = 1;
    let phase = 0; // seconds since the current period began

    addAnimationTask(
        manager,
        createAnimationTask((owner, deltaMs) => {
            // With fixedDeltaMs set, the manager advances by that amount whatever delta it was passed.
            const stepMs = owner.fixedDeltaMs > 0 ? owner.fixedDeltaMs : deltaMs;
            if (Number.isFinite(stepMs) && stepMs > 0) {
                phase = (phase + stepMs / 1000) % periodSeconds;
            }
            lamp.intensity = strength * flashShape(phase);
        }),
    );

    return (value: number): void => {
        if (!(value > 0 && value <= 1)) {
            throw new RangeError(`strength must be more than 0 and at most 1, got ${value}`);
        }
        strength = value;
    };
}
