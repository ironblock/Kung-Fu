import { addAnimationTask, createAnimationTask, type AnimationManager } from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const RISE_MS = 200;
const FALL_MS = 200;

// Linear rise from REST_SCALE to PEAK_SCALE, then linear fall back to REST_SCALE.
function pulseScale(elapsedMs: number): number {
    if (elapsedMs < RISE_MS) {
        return REST_SCALE + (PEAK_SCALE - REST_SCALE) * (elapsedMs / RISE_MS);
    }
    return PEAK_SCALE - (PEAK_SCALE - REST_SCALE) * ((elapsedMs - RISE_MS) / FALL_MS);
}

/**
 * Returns the press handler for one button. Each call starts a pulse from its
 * beginning immediately, restarting any pulse already running. Nothing moves
 * until the first call. The caller must update `manager` every frame.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;

    // One task per button, reused for every press. When a pulse ends the task is
    // only deactivated, not removed: removing it from inside the manager's update
    // could skip other tasks in that frame.
    const task = createAnimationTask((_manager, deltaMs) => {
        if (!task.active) {
            return;
        }
        elapsedMs += deltaMs;
        if (elapsedMs >= RISE_MS + FALL_MS) {
            button.scale = REST_SCALE;
            task.active = false;
            return;
        }
        button.scale = pulseScale(elapsedMs);
    });
    task.active = false;

    return () => {
        elapsedMs = 0;
        button.scale = REST_SCALE;
        task.active = true;
        // Re-add only if the manager no longer holds the task (first press, or it was cleared).
        if (!manager.animations.includes(task)) {
            addAnimationTask(manager, task);
        }
    };
}
