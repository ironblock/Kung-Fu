import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by exactly `ms`
 * milliseconds in a single update, regardless of the manager's fixed step.
 *
 * `fixedDeltaMs` is suspended for the duration of the call and restored
 * afterwards (even if the update throws), so later frames step the manager
 * exactly as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a finite positive number, got ${ms}`);
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0; // assumed: 0 means "not fixed-step"; the whole delta is applied at once
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
