import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type PreUpdateHook = (manager: AnimationManager, deltaMs: number) => void;

/**
 * Creates an ordinary AnimationManager that calls `onStep` once per
 * updateAnimationManager call, with the step that update applied.
 *
 * The report is made through the manager's own `_preUpdate` slot. That slot is
 * wrapped with an accessor, so any later assignment to `_preUpdate` by other
 * code is kept as an inner hook and still runs, and the report keeps happening.
 * Each manager has its own closure, so it reports only its own updates.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    let inner: PreUpdateHook | undefined = manager._preUpdate;

    const report: PreUpdateHook = (m, deltaMs) => {
        // Per the library notes: with fixedDeltaMs > 0 the update uses it and
        // ignores the passed delta; otherwise a negative or non-finite delta
        // makes the update do nothing, so the applied step is 0.
        const fixed = m.fixedDeltaMs;
        let step: number;
        if (fixed > 0) {
            step = fixed;
        } else if (Number.isFinite(deltaMs) && deltaMs >= 0) {
            step = deltaMs;
        } else {
            step = 0;
        }
        onStep(step);
        if (inner) {
            inner(m, deltaMs);
        }
    };

    Object.defineProperty(manager, "_preUpdate", {
        configurable: true,
        enumerable: true,
        get: () => report,
        set: (fn: PreUpdateHook | undefined) => {
            inner = fn ?? undefined;
        },
    });

    return manager;
}
