import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by `ms` milliseconds
 * in a single update, then restores the manager's fixed-step setting so that
 * later frames behave as they did before the call.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite, non-negative number (got ${ms})`);
    }
    if (ms === 0) {
        return;
    }

    // Run the whole span as one unfixed step, regardless of the manager's
    // fixed step, so the skip is not quantised to whole fixed steps.
    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
