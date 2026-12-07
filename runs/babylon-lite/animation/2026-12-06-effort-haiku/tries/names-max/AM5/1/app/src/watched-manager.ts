import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that calls `onStep` once for each update,
 * with the step the library passes to `onUpdate`.
 *
 * The report uses the manager's `onUpdate` option, which is fixed at creation and
 * declared readonly. The mutable internal hooks (`_preUpdate`, `_taskCategoryHandler`)
 * are not used. Every call builds its own callback, so a manager reports only its
 * own updates.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    return createAnimationManager({
        onUpdate: (stepMs: number) => onStep(stepMs),
    });
}
