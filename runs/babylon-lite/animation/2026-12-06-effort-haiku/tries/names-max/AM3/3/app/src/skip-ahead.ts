import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by exactly `ms`
 * milliseconds, in one update, as if that much time had passed at once.
 *
 * A fixed-step manager (`fixedDeltaMs` > 0) only moves in whole steps, so for
 * this one update its fixed step is turned off (`fixedDeltaMs` set to 0) and
 * then restored. Managers that are not fixed-step are not touched.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite number >= 0, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const fixedDeltaMs = manager.fixedDeltaMs;
    const isFixedStep = fixedDeltaMs > 0;
    if (isFixedStep) {
        manager.fixedDeltaMs = 0;
    }
    try {
        updateAnimationManager(manager, ms);
    } finally {
        if (isFixedStep) {
            manager.fixedDeltaMs = fixedDeltaMs;
        }
    }
}
