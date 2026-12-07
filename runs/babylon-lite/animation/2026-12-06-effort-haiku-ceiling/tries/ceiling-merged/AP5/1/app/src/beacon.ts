import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/** Time for the flash to rise from 0 to its peak, in ms. */
const RISE_MS = 100;
/** Time for the flash to fall from its peak back to 0, in ms. */
const FALL_MS = 100;

/**
 * Starts a warning beacon on `manager`. Its clock starts now. Each period
 * opens with a flash: `lamp.intensity` rises linearly from 0 to the peak in
 * 0.1 s, falls linearly back to 0 in 0.1 s, then stays at 0 until the period
 * ends. This repeats forever.
 *
 * The beacon is a plain animation task with its own clock. It does not use a
 * property animation group, so it never has to turn on blending on a manager
 * that other beacons or animations may share.
 *
 * Returns a function that sets the peak (strength), in (0, 1]. It starts at 1.
 * A new strength is only stored. The next update writes it, and the rhythm
 * keeps going without a restart.
 */
export function startBeacon(manager: AnimationManager, lamp: { intensity: number }, periodSeconds: number): (strength: number) => void {
    if (!Number.isFinite(periodSeconds) || periodSeconds < 0.5) {
        throw new RangeError(`startBeacon: periodSeconds must be a finite number of at least 0.5, got ${periodSeconds}`);
    }

    const periodMs = periodSeconds * 1000;
    // Time into the current period, in ms. Counting in ms (the unit the
    // manager passes) and wrapping each update keeps whole-ms deltas exact and
    // stops drift over long runs.
    let phaseMs = 0;
    let strength = 1;

    const task = createAnimationTask((_manager, deltaMs) => {
        // The manager already skips bad deltas. This guard just makes sure the
        // phase can never go negative or become NaN.
        if (!Number.isFinite(deltaMs) || deltaMs < 0) {
            return;
        }
        phaseMs = (phaseMs + deltaMs) % periodMs;
        lamp.intensity = strength * flashLevel(phaseMs);
    });
    addAnimationTask(manager, task);

    return (newStrength: number): void => {
        if (!(newStrength > 0 && newStrength <= 1)) {
            throw new RangeError(`beacon strength must be more than 0 and at most 1, got ${newStrength}`);
        }
        strength = newStrength;
    };
}

/** Flash shape for a unit peak, `phaseMs` into the period: a 0 -> 1 -> 0 triangle, then dark. */
function flashLevel(phaseMs: number): number {
    if (phaseMs < RISE_MS) {
        return phaseMs / RISE_MS;
    }
    if (phaseMs < RISE_MS + FALL_MS) {
        return (RISE_MS + FALL_MS - phaseMs) / FALL_MS;
    }
    return 0;
}
