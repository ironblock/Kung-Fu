import {
    addAnimationTask,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Starts a flashing beacon driven by an animation task on `manager`.
 *
 * Each period: intensity rises linearly from 0 to the strength over 0.1 s,
 * falls back to 0 over the next 0.1 s, and stays at 0 for the rest of the period.
 *
 * The beacon keeps its own phase, advanced by each update's delta, so changing
 * the strength never shifts the rhythm. The returned setter takes effect at the
 * next update.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    let strength = 1;
    // Position within the current period, in seconds, in [0, periodSeconds).
    let phase = 0;

    const task = createAnimationTask((_manager, deltaMs) => {
        phase = (phase + deltaMs / 1000) % periodSeconds;

        let level = 0;
        if (phase < RISE_SECONDS) {
            level = phase / RISE_SECONDS;
        } else if (phase < RISE_SECONDS + FALL_SECONDS) {
            level = (RISE_SECONDS + FALL_SECONDS - phase) / FALL_SECONDS;
        }

        lamp.intensity = level * strength;
    });

    addAnimationTask(manager, task);

    return (newStrength: number) => {
        strength = newStrength;
    };
}
