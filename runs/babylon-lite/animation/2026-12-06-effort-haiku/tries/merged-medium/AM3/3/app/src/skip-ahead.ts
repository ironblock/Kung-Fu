import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advances everything on an animation manager (clips, tasks, weight fades)
 * by exactly `ms` milliseconds in a single update.
 *
 * With a fixed step (`fixedDeltaMs > 0`) the library ignores the delta passed
 * to updateAnimationManager, so the step is lifted for this one call and
 * restored afterwards. The manager's fixed step, and its `_lastTime`, are put
 * back exactly as they were, so later frames behave as before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite, non-negative number, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const savedFixedDeltaMs = manager.fixedDeltaMs;
    const savedLastTime = manager._lastTime;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = savedFixedDeltaMs;
        manager._lastTime = savedLastTime;
    }
}
