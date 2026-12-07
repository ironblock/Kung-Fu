import { createAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

type PreUpdate = (manager: AnimationManager, deltaMs: number) => void;

// The step an update applies: the fixed step when one is set (it replaces deltaMs),
// otherwise deltaMs, or 0 when the library ignores the update (negative or non-finite delta).
function appliedStep(manager: AnimationManager, deltaMs: number): number {
    if (manager.fixedDeltaMs > 0) return manager.fixedDeltaMs;
    if (Number.isFinite(deltaMs) && deltaMs >= 0) return deltaMs;
    return 0;
}

/**
 * Creates an ordinary AnimationManager that reports the step of every update.
 *
 * The report is made through the manager's `_preUpdate` slot. That slot is an
 * accessor here: anything else that assigns `_preUpdate` later (for example
 * weighted blending or fading) is kept as an inner hook that runs before the
 * report, so it does not displace the report.
 */
export function createWatchedManager(onStep: (stepMs: number) => void): AnimationManager {
    const manager = createAnimationManager();
    let inner: PreUpdate | undefined;

    const watched: PreUpdate = (m, deltaMs) => {
        if (inner) inner(m, deltaMs);
        onStep(appliedStep(m, deltaMs));
    };

    Object.defineProperty(manager, "_preUpdate", {
        configurable: true,
        enumerable: true,
        get: () => watched,
        set: (value: PreUpdate | null | undefined) => {
            inner = value && value !== watched ? value : undefined;
        },
    });

    return manager;
}
