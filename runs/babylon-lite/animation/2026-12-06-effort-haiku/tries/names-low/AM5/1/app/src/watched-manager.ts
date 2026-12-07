import { createAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update's step
 * to `onStep`. The callback is wired through the manager's own `onUpdate`
 * option, so each manager reports only its own updates.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (stepMs: number) => {
            onStep(stepMs);
        },
    });
}
