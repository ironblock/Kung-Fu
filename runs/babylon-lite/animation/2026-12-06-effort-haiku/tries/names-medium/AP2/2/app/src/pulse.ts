import {
    addAnimationTask,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const HALF_PULSE_MS = 200;

/**
 * Creates a pulse for one button. The returned function starts a new pulse
 * (scale 1 -> 1.5 -> 1, linear, 200 ms each way) on `manager`. Calling it while
 * a pulse is running restarts that pulse from the beginning.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;

    // One task per button, reused for every press, so tasks don't pile up in the manager.
    const task = createAnimationTask((_manager, deltaMs, self) => {
        elapsedMs += deltaMs;

        if (elapsedMs >= 2 * HALF_PULSE_MS) {
            button.scale = REST_SCALE;
            self.active = false;
            return;
        }

        // 0 -> 1 on the way up, 1 -> 0 on the way down.
        const t = elapsedMs <= HALF_PULSE_MS
            ? elapsedMs / HALF_PULSE_MS
            : 2 - elapsedMs / HALF_PULSE_MS;
        button.scale = REST_SCALE + (PEAK_SCALE - REST_SCALE) * t;
    });

    return () => {
        elapsedMs = 0;
        button.scale = REST_SCALE;
        task.active = true;
        // The manager may have dropped the task after an earlier pulse finished; re-add it if so.
        if (!manager.animations.includes(task)) {
            addAnimationTask(manager, task);
        }
    };
}
