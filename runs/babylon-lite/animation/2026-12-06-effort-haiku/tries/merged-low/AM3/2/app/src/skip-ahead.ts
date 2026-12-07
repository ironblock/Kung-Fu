import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on `manager` (groups, tasks, weight fades) by exactly
 * `ms` milliseconds in a single update.
 *
 * With a fixed step set, updateAnimationManager ignores the delta it is given,
 * so the fixed step is cleared for this one update and restored afterwards,
 * even if the update throws.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite non-negative number, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
