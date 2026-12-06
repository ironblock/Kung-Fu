import {
    addAnimationTask,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const HALF_MS = 200;
const TOTAL_MS = HALF_MS * 2;

function scaleAt(elapsedMs: number): number {
    if (elapsedMs <= HALF_MS) {
        return REST_SCALE + (PEAK_SCALE - REST_SCALE) * (elapsedMs / HALF_MS);
    }
    return PEAK_SCALE - (PEAK_SCALE - REST_SCALE) * ((elapsedMs - HALF_MS) / HALF_MS);
}

/**
 * Creates a pulse for one button. Call the returned function on each press.
 * Each press restarts the pulse from its beginning. Nothing changes until the
 * first press, and the button rests at scale 1 once a pulse finishes.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;

    const task = createAnimationTask((_manager, deltaMs, self) => {
        if (!self.active) {
            return;
        }
        elapsedMs = Math.min(elapsedMs + deltaMs, TOTAL_MS);
        if (elapsedMs >= TOTAL_MS) {
            button.scale = REST_SCALE;
            self.active = false;
        } else {
            button.scale = scaleAt(elapsedMs);
        }
    });

    return () => {
        elapsedMs = 0;
        button.scale = REST_SCALE;
        task.active = true;
        // Re-add if the manager no longer holds this task, so later presses still pulse.
        if (!manager.animations.includes(task)) {
            addAnimationTask(manager, task);
        }
    };
}
