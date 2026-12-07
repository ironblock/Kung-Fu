import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update.
 *
 * The step is delivered through the manager's own `onUpdate` option, which is
 * bound to this manager only (no shared or global state). Nothing else on the
 * manager is replaced, so tasks and clips added later, and weighted blending or
 * weight fades switched on later, behave as they do on a plain manager.
 *
 * `onStep` receives the `deltaMs` value passed to the update function for that
 * update.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (deltaMs: number) => {
            onStep(deltaMs);
        },
    });
}
