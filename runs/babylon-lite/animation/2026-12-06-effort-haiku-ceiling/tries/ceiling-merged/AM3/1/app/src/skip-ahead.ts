import { updateAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Moves everything on `manager` (its groups, its other tasks and any weight
 * fades) forward by exactly `ms` milliseconds, as one update of that size.
 *
 * A manager with `fixedDeltaMs` above 0 ignores the delta given to
 * `updateAnimationManager` and always steps by its fixed amount. So for this
 * one update the fixed step is turned off, and then it is put back exactly as
 * it was, even if the update throws. Later frames behave as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }

    const fixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = fixedDeltaMs;
    }
}
