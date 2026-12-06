import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances every clip, task and weight fade on `manager` by exactly `ms`
 * milliseconds in a single update, regardless of whether the manager was
 * created with a fixed step.
 *
 * ASSUMPTION (unverified; the library source is not available here):
 * a `fixedDeltaMs` of 0 disables fixed stepping, so the manager advances by
 * the full `ms` in one pass. `fixedDeltaMs` is restored afterwards, so later
 * frames use the manager's original step.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!(ms > 0) || !Number.isFinite(ms)) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
