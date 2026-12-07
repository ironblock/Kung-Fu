import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on `manager` (clips, tasks and weight fades) by exactly
 * `ms` milliseconds in a single update.
 *
 * A manager with `fixedDeltaMs > 0` ignores the delta passed to
 * `updateAnimationManager`, so the fixed step is swapped for `ms` for the one
 * update and restored afterwards, even if the update throws. The manager's
 * other state is left as it was, so later frames run as before, fixed step
 * included.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }
    const savedFixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = ms;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
    }
}
