import { updateAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by `ms` milliseconds in a
 * single update, regardless of whether the manager uses a fixed step.
 *
 * The manager's `fixedDeltaMs` is suspended for the duration of the one update and
 * restored afterwards, so the manager's fixed-step behaviour on later frames is unchanged.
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
