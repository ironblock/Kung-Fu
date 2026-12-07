import { createAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports each update through `onStep`.
 *
 * The report uses the manager's public `onUpdate` option, which is set once at creation
 * and is bound to this manager's closure, so each manager reports only its own updates.
 * Nothing else on the manager (animations, tasks, blending, weight fades) is touched.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (deltaMs: number) => {
            onStep(deltaMs);
        },
    });
}
