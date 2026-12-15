// A student's answer, copied as it was from runs/babylon-lite/animation/2026-12-06-effort-haiku/tries/names-low/AP2/1, which passed AP2. It keeps its own clock in a task and writes `scale` itself, with no clip.
import {
    addAnimationTask,
    createAnimationTask,
    type AnimationManager,
} from "@babylonjs/lite";

const PEAK_SCALE = 1.5;
const REST_SCALE = 1;
const HALF_DURATION_MS = 200;
const TOTAL_DURATION_MS = HALF_DURATION_MS * 2;

/**
 * Creates a pulse for one button. The returned function starts a new pulse
 * from its beginning on every call, including while a pulse is already running.
 * Nothing changes until the returned function is first called.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;
    let pulsing = false;

    const task = createAnimationTask((_manager, deltaMs, self) => {
        if (!pulsing) {
            return;
        }

        elapsedMs += deltaMs;

        if (elapsedMs >= TOTAL_DURATION_MS) {
            button.scale = REST_SCALE;
            pulsing = false;
            self.active = false;
            return;
        }

        const rise = Math.min(elapsedMs, HALF_DURATION_MS) / HALF_DURATION_MS;
        const fall = Math.max(elapsedMs - HALF_DURATION_MS, 0) / HALF_DURATION_MS;
        const t = elapsedMs < HALF_DURATION_MS ? rise : 1 - fall;
        button.scale = REST_SCALE + (PEAK_SCALE - REST_SCALE) * t;
    });

    addAnimationTask(manager, task);

    return () => {
        elapsedMs = 0;
        pulsing = true;
        task.active = true;
    };
}
