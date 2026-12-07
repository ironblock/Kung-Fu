import { updateAnimationManager } from "@babylonjs/lite";
import type { AnimationManager } from "@babylonjs/lite";

/**
 * Advance everything on `manager` (clips, tasks and weight fades) by exactly
 * `ms` milliseconds in one update, as if that much time had passed at once.
 *
 * A manager with `fixedDeltaMs` above 0 ignores the delta it is given on every
 * update, so the step is cleared for this one update and restored afterwards.
 * The manager's own step is left exactly as it was, so later frames behave as
 * before.
 */
export function skipAhead(manager: AnimationManager, ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
        throw new RangeError(`skipAhead: ms must be a positive finite number, got ${ms}`);
    }

    const fixedDeltaMs = manager.fixedDeltaMs;
    manager.fixedDeltaMs = 0;
    try {
        updateAnimationManager(manager, ms);
    } finally {
        manager.fixedDeltaMs = fixedDeltaMs;
    }
}
