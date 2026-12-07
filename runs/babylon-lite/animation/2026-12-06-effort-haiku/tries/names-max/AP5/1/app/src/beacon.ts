import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

// Brightness of one flash, from 0 to 1, at `t` seconds into a period.
function flashEnvelope(t: number): number {
    if (t < RISE_SECONDS) {
        return t / RISE_SECONDS;
    }
    const fallEnd = RISE_SECONDS + FALL_SECONDS;
    if (t < fallEnd) {
        return (fallEnd - t) / FALL_SECONDS;
    }
    return 0;
}

/**
 * Flashes `lamp` once per period of `periodSeconds` (at least 0.5), driven by
 * `manager`, which the caller updates every frame. Flashing begins as soon as
 * this is called.
 *
 * The returned setter changes the flash peak. It must be more than 0 and at
 * most 1, and it starts at 1. A new value takes effect at the next update and
 * does not change the rhythm.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    if (!(periodSeconds >= 0.5)) {
        throw new RangeError(`periodSeconds must be at least 0.5, got ${periodSeconds}`);
    }

    // Seconds into the current period, advanced by the deltas the manager passes
    // to this task. Each beacon keeps its own clock, so several can share a manager.
    let phase = 0;
    let strength = 1;

    addAnimationTask(
        manager,
        createAnimationTask((_manager, deltaMs) => {
            phase = (phase + deltaMs / 1000) % periodSeconds;
            lamp.intensity = strength * flashEnvelope(phase);
        }),
    );

    return (next: number) => {
        if (!(next > 0 && next <= 1)) {
            throw new RangeError(`strength must be more than 0 and at most 1, got ${next}`);
        }
        strength = next;
    };
}
