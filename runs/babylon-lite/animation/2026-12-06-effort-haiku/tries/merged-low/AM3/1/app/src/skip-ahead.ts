import { updateAnimationManager, type AnimationManager } from "@babylonjs/lite";

/**
 * Advance everything on `manager` (clips, tasks and weight fades) by exactly
 * `ms` milliseconds in one update, whether or not the manager uses a fixed step.
 *
 * With `fixedDeltaMs` above 0, updateAnimationManager ignores the delta it is
 * given, so the fixed step is set to 0 for this one update and then restored.
 * That makes the update use `ms` directly. The restore runs even if the update
 * throws, so later frames step exactly as they did before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
        throw new RangeError(`skipAhead: ms must be a finite, non-negative number, got ${ms}`);
    }
    if (ms === 0) {
        return;
    }

    const fixed = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = fixed;
    }
}
