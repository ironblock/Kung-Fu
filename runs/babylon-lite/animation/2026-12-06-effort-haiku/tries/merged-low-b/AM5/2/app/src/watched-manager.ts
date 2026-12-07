import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type PreUpdateHook = (manager: AnimationManager, deltaMs: number) => void;

/**
 * Creates an ordinary AnimationManager that reports the step each
 * updateAnimationManager call applies.
 *
 * The step is fixedDeltaMs when that is above 0 (the library then ignores the
 * deltaMs passed in), otherwise the deltaMs passed in. A negative or non-finite
 * deltaMs makes the library do nothing, so it is reported as 0.
 *
 * The report goes through the manager's `_preUpdate` slot. That slot is
 * wrapped by an accessor so that a hook installed later by other code (for
 * example by enablePropertyAnimationBlending) is still called, and ours is
 * never replaced.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    let inner: PreUpdateHook | undefined;

    const watched: PreUpdateHook = (m, deltaMs) => {
        const fixed = m.fixedDeltaMs;
        const step = fixed > 0 ? fixed : Number.isFinite(deltaMs) && deltaMs >= 0 ? deltaMs : 0;
        onStep(step);
        inner?.(m, deltaMs);
    };

    Object.defineProperty(manager, "_preUpdate", {
        configurable: true,
        enumerable: true,
        get: () => watched,
        set: (value: PreUpdateHook | undefined) => {
            inner = value;
        },
    });

    return manager;
}
