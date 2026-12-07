import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

const PEAK_SCALE = 1.5;
const UP_MS = 200;
const DOWN_MS = 200;
const TOTAL_MS = UP_MS + DOWN_MS;

/**
 * Creates a press pulse for one button. The returned function starts a new
 * pulse from its beginning on every call (including during a pulse).
 * The button's scale goes 1 -> 1.5 over 0.2 s, back to 1 over the next 0.2 s,
 * then rests at 1. Nothing changes until the first call.
 *
 * The task is added to `manager` once and stays there; it does nothing while
 * idle. The caller is responsible for calling updateAnimationManager each frame.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;
    let running = false;

    const task = createAnimationTask((_manager, deltaMs) => {
        if (!running) {
            return;
        }
        elapsedMs += deltaMs;
        if (elapsedMs >= TOTAL_MS) {
            running = false;
            button.scale = 1;
            return;
        }
        if (elapsedMs <= UP_MS) {
            button.scale = 1 + (PEAK_SCALE - 1) * (elapsedMs / UP_MS);
        } else {
            button.scale = PEAK_SCALE - (PEAK_SCALE - 1) * ((elapsedMs - UP_MS) / DOWN_MS);
        }
    });

    addAnimationTask(manager, task);

    return () => {
        elapsedMs = 0;
        running = true;
        button.scale = 1;
    };
}
