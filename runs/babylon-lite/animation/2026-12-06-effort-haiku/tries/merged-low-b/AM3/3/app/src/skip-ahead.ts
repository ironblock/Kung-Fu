import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on `manager` (clips, tasks, weight fades) by exactly `ms`
 * milliseconds in a single update, as if that much time had passed at once.
 *
 * A manager with `fixedDeltaMs > 0` ignores the delta passed to
 * `updateAnimationManager`, so the fixed step is suspended for this one update
 * and restored afterwards. The manager is otherwise left untouched.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite, non-negative number, got ${ms}`);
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
