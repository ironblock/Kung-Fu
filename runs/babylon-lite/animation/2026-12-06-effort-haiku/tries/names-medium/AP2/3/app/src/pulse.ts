import {
    addAnimationTask,
    createAnimationTask,
    removeAnimationTask,
    type AnimationManager,
    type AnimationTask,
} from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const RISE_MS = 200;
const FALL_MS = 200;
const PULSE_MS = RISE_MS + FALL_MS;

/**
 * Returns a function that starts a press pulse on `button`: scale goes from 1 up to
 * 1.5 over 0.2 s, then back down to 1 over the next 0.2 s, then rests at 1.
 * Each call starts a fresh pulse from the beginning, cancelling any pulse in progress.
 * The caller must advance `manager` every frame (e.g. updateAnimationManager).
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let current: AnimationTask | undefined;

    const cancel = (): void => {
        if (current === undefined) {
            return;
        }
        current.active = false;
        if (manager.animations.includes(current)) {
            removeAnimationTask(manager, current);
        }
        current = undefined;
    };

    return (): void => {
        cancel();
        button.scale = REST_SCALE;

        let elapsedMs = 0;
        const task = createAnimationTask((_manager, deltaMs, self) => {
            if (!self.active) {
                return;
            }
            elapsedMs += deltaMs;
            if (elapsedMs >= PULSE_MS) {
                button.scale = REST_SCALE;
                self.active = false;
                return;
            }
            if (elapsedMs < RISE_MS) {
                button.scale = REST_SCALE + (PEAK_SCALE - REST_SCALE) * (elapsedMs / RISE_MS);
            } else {
                const fallProgress = (elapsedMs - RISE_MS) / FALL_MS;
                button.scale = PEAK_SCALE - (PEAK_SCALE - REST_SCALE) * fallProgress;
            }
        });

        current = task;
        addAnimationTask(manager, task);
    };
}
