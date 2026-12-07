import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

// A flash rises to its peak over RISE_SECONDS and falls back to 0 over the same time.
const RISE_SECONDS = 0.1;
const FLASH_SECONDS = 2 * RISE_SECONDS;

/**
 * Makes `lamp.intensity` flash at the start of every period of `periodSeconds` (at least 0.5).
 * The first period starts now. The lamp is set on each update of `manager`.
 *
 * Returns a setter for the flash strength. It must be more than 0 and at most 1, and it throws a
 * RangeError otherwise. The strength starts at 1. A new strength shows at the next update and does
 * not change the timing of the flashes.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    if (!(Number.isFinite(periodSeconds) && periodSeconds >= 0.5)) {
        throw new RangeError(`periodSeconds must be at least 0.5, got ${periodSeconds}`);
    }

    let flashStrength = 1;
    let phase = 0; // seconds into the current period, in [0, periodSeconds)

    addAnimationTask(
        manager,
        createAnimationTask((_manager, deltaMs) => {
            if (Number.isFinite(deltaMs) && deltaMs > 0) {
                phase = (phase + deltaMs / 1000) % periodSeconds;
            }
            lamp.intensity = flashStrength * flashShape(phase);
        }),
    );

    return (strength: number) => {
        if (!(strength > 0 && strength <= 1)) {
            throw new RangeError(`flash strength must be more than 0 and at most 1, got ${strength}`);
        }
        flashStrength = strength;
    };
}

// The flash profile at a phase of the period: 0 rising to 1 at RISE_SECONDS, back to 0 at
// FLASH_SECONDS, then 0 for the rest of the period.
function flashShape(phase: number): number {
    if (phase < RISE_SECONDS) {
        return phase / RISE_SECONDS;
    }
    if (phase < FLASH_SECONDS) {
        return (FLASH_SECONDS - phase) / RISE_SECONDS;
    }
    return 0;
}
