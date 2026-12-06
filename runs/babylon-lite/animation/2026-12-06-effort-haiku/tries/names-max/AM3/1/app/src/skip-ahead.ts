import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by exactly `ms`
 * milliseconds in a single update, as if that much time had passed at once.
 *
 * A manager with a fixed step (`fixedDeltaMs > 0`) would normally advance in
 * whole steps. For this one update its step is set to 0 (no fixed step), so
 * `ms` is applied as given. The original step is put back afterwards, even if
 * the update throws, so later frames run with the same fixed step as before.
 *
 * `ms` must be finite and not negative. 0 does nothing.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite, non-negative number, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const step = manager.fixedDeltaMs;
    const hasFixedStep = step > 0 && Number.isFinite(step);
    if (!hasFixedStep) {
        updateAnimationManager(manager, ms);
        return;
    }

    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = step;
    }
}
