import {
    addAnimationTask,
    createAnimationTask,
    type AnimationManager,
    type AnimationTask,
} from "@babylonjs/lite";

const PEAK_SCALE = 1.5;
const RISE_MS = 200;
const FALL_MS = 200;

/**
 * Returns a function that starts a press pulse on `button`: scale goes 1 -> 1.5 linearly over
 * RISE_MS, then 1.5 -> 1 linearly over FALL_MS, then rests at 1. Nothing moves until the returned
 * function is called. Time comes from the deltaMs (milliseconds) that `manager` passes to its tasks
 * on each update.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;

    const task: AnimationTask = createAnimationTask((_manager, deltaMs) => {
        if (!task.active) {
            return;
        }
        elapsedMs += deltaMs;
        if (elapsedMs < RISE_MS) {
            button.scale = 1 + (PEAK_SCALE - 1) * (elapsedMs / RISE_MS);
        } else if (elapsedMs < RISE_MS + FALL_MS) {
            button.scale = PEAK_SCALE - (PEAK_SCALE - 1) * ((elapsedMs - RISE_MS) / FALL_MS);
        } else {
            button.scale = 1;
            task.active = false;
        }
    });
    task.active = false;

    return () => {
        // Restart from the beginning immediately, even mid-pulse. This button only ever has one
        // task, so a press during a pulse restarts it rather than adding a second one.
        elapsedMs = 0;
        button.scale = 1;
        if (manager.animations.indexOf(task) === -1) {
            addAnimationTask(manager, task);
        }
        task.active = true;
    };
}
