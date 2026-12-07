import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update.
 *
 * The `onUpdate` option is set once, at construction, and is private to this
 * manager. Nothing else is installed globally, so other managers are not
 * affected. Clips, tasks, weighted blending and weight fades added to the
 * manager later do not replace this hook.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (deltaMs: number) => {
            onStep(deltaMs);
        },
    });
}
