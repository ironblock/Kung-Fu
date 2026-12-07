import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/** Lamp level, 0 to 1, at `phase` seconds into a period: a rise, a fall, then 0 for the rest. */
function flashLevel(phase: number): number {
    if (phase < RISE_SECONDS) {
        return phase / RISE_SECONDS;
    }
    const flashEnd = RISE_SECONDS + FALL_SECONDS;
    if (phase < flashEnd) {
        return (flashEnd - phase) / FALL_SECONDS;
    }
    return 0;
}

/**
 * Makes `lamp.intensity` flash once per `periodSeconds`, starting now.
 *
 * The flashing is a task on `manager`, so it advances on each `updateAnimationManager(manager, deltaMs)`.
 * Returns a setter for the peak strength: more than 0, at most 1, and 1 to begin with.
 * A new strength is applied at the next update and does not change the timing.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    if (!Number.isFinite(periodSeconds) || periodSeconds < 0.5) {
        throw new RangeError(`periodSeconds must be a finite number of at least 0.5, got ${periodSeconds}`);
    }

    let strength = 1;
    let phase = 0; // seconds into the current period

    addAnimationTask(
        manager,
        createAnimationTask((owner, deltaMs) => {
            // With fixedDeltaMs above 0 the manager steps by that value and ignores deltaMs.
            const ms = owner.fixedDeltaMs > 0 ? owner.fixedDeltaMs : deltaMs;
            if (!Number.isFinite(ms) || ms < 0) {
                return;
            }
            phase = (phase + ms / 1000) % periodSeconds;
            lamp.intensity = strength * flashLevel(phase);
        }),
    );

    return (value: number) => {
        if (!(value > 0 && value <= 1)) {
            throw new RangeError(`flash strength must be more than 0 and at most 1, got ${value}`);
        }
        strength = value;
    };
}
