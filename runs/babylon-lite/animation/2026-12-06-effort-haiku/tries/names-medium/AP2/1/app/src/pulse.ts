import { addAnimationTask, createAnimationTask } from "@babylonjs/lite";
import type { AnimationManager, AnimationTask } from "@babylonjs/lite";

const REST_SCALE = 1;
const PEAK_SCALE = 1.5;
const UP_MS = 200;
const DOWN_MS = 200;
const TOTAL_MS = UP_MS + DOWN_MS;

/**
 * Creates a press handler that pulses `button.scale` from 1 up to 1.5 over 0.2 s,
 * then back down to 1 over the next 0.2 s, then rests at 1.
 * Nothing is touched until the returned function is called. Every call restarts
 * the pulse from its beginning, even if one is already running.
 */
export function createPulse(manager: AnimationManager, button: { scale: number }): () => void {
    let elapsedMs = 0;

    const task: AnimationTask = createAnimationTask((_manager, deltaMs, self) => {
        if (!self.active) {
            return;
        }

        elapsedMs += deltaMs;

        if (elapsedMs >= TOTAL_MS) {
            button.scale = REST_SCALE;
            self.active = false;
            return;
        }

        if (elapsedMs <= UP_MS) {
            const t = elapsedMs / UP_MS;
            button.scale = REST_SCALE + (PEAK_SCALE - REST_SCALE) * t;
        } else {
            const t = (elapsedMs - UP_MS) / DOWN_MS;
            button.scale = PEAK_SCALE - (PEAK_SCALE - REST_SCALE) * t;
        }
    });
    task.active = false;

    return () => {
        elapsedMs = 0;
        button.scale = REST_SCALE;
        task.active = true;
        // The task may still be registered from an earlier pulse (it is only
        // deactivated when it finishes), so only add it when it is missing.
        if (!manager.animations.includes(task)) {
            addAnimationTask(manager, task);
        }
    };
}
