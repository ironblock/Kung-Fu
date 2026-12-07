import { createAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Creates an ordinary animation manager that reports the step of every update.
 *
 * `onStep` is called once per `updateAnimationManager` call, with the step (in ms)
 * that the update applied to the animations:
 * - with `fixedDeltaMs` above 0, the library uses that value and ignores the delta passed in;
 * - otherwise a negative or non-finite delta makes the update do nothing, so 0 is reported.
 *
 * The report is hooked through the manager's own `_preUpdate` slot. It is an accessor so
 * that if the library later assigns `_preUpdate` (for example when blending is enabled),
 * the report keeps firing and the assigned function still runs after it.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    let assignedPreUpdate: ((m: AnimationManager, deltaMs: number) => void) | undefined;

    const reportStep = (deltaMs: number): void => {
        let stepMs: number;
        if (manager.fixedDeltaMs > 0) {
            stepMs = manager.fixedDeltaMs;
        } else if (Number.isFinite(deltaMs) && deltaMs >= 0) {
            stepMs = deltaMs;
        } else {
            stepMs = 0;
        }
        onStep(stepMs);
    };

    Object.defineProperty(manager, "_preUpdate", {
        configurable: true,
        enumerable: true,
        get() {
            return (m: AnimationManager, deltaMs: number): void => {
                reportStep(deltaMs);
                assignedPreUpdate?.(m, deltaMs);
            };
        },
        set(fn: ((m: AnimationManager, deltaMs: number) => void) | undefined) {
            assignedPreUpdate = fn;
        },
    });

    return manager;
}
