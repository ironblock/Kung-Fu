import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const RISE_SECONDS = 0.1;
const FALL_SECONDS = 0.1;

/**
 * Makes `lamp.intensity` flash once per `periodSeconds`, starting immediately.
 *
 * Each period begins with a flash: intensity rises steadily from 0 to the current
 * strength over RISE_SECONDS, falls back to 0 over FALL_SECONDS, and stays at 0
 * for the rest of the period.
 *
 * The beacon is a task on `manager`, so the caller must keep calling
 * updateAnimationManager each frame. Several beacons may share one manager.
 *
 * Returns a setter for the peak strength (more than 0, at most 1; starts at 1).
 * A new value shows at the next manager update and does not affect the timing.
 */
export function startBeacon(
    manager: AnimationManager,
    lamp: { intensity: number },
    periodSeconds: number,
): (strength: number) => void {
    let strength = 1;
    let phaseSeconds = 0; // position within the current period

    const task = createAnimationTask((_manager, deltaMs) => {
        phaseSeconds = (phaseSeconds + deltaMs / 1000) % periodSeconds;

        let ramp = 0;
        if (phaseSeconds < RISE_SECONDS) {
            ramp = phaseSeconds / RISE_SECONDS;
        } else if (phaseSeconds < RISE_SECONDS + FALL_SECONDS) {
            ramp = 1 - (phaseSeconds - RISE_SECONDS) / FALL_SECONDS;
        }
        lamp.intensity = strength * ramp;
    });
    task.active = true;
    addAnimationTask(manager, task);

    return (next: number) => {
        strength = next;
    };
}
